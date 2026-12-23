"""pd_film.py — "এই ধাঁধার উত্তর ভুল হলেই মৃত্যু! (Part 1)" — 45s, 1080x1920.

বাঙ্কার, ধাতব চেয়ারে বাঁধা রায়ান, গলায় টাইটানিয়াম কলার + টাইমার,
সামনে ডিসপ্লে বোর্ডে ধাঁধা, তিনটি কাঁচের বাক্স (আগুন/পানি/বিষাক্ত গ্যাস),
ভুল উত্তরে লাল অ্যালার্ম, শেষে স্পাইক-সিলিং নেমে আসা — তারপর সিমলেস লুপ।

    python3 pd_film.py qa|preview|render|thumb
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

import bk_film as K
import bntext as B
import cel
from dd_film import clamp, ff, vignette

W, H = 1080, 1920
FPS, SR = 24, 48000
DUR = 45.0
NFR = int(DUR * FPS)
BUILD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build")
ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "pd")

INK = (14, 12, 18)
RED = (255, 62, 52)
GOLD = (255, 206, 64)
CYAN = (120, 216, 255)

# ---------------------------------------------------------------- কাস্ট
cel.CHAR["ryan"] = dict(
    skin=(226, 176, 138), hair=(26, 24, 30), shirt=(62, 92, 104),
    pant=(44, 48, 58), shoe=(30, 30, 36), style="short",
    beard=(58, 44, 40),
)

# ---------------------------------------------------------------- VO
ORDER = ["p1", "p2", "p3", "p4", "p5"]
AUD = {}
for c in ORDER:
    p = os.path.join(ASSETS, "w", c + ".wav")
    with wave.open(p) as w:
        n = w.getnframes()
        AUD[c] = np.frombuffer(w.readframes(n), np.int16).astype(np.float32) / 32768.0


def _span(a, thr=0.045):
    win = int(0.02 * SR)
    e = np.abs(a[: len(a) // win * win]).reshape(-1, win).max(1)
    idx = np.where(e > thr)[0]
    return (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, 0.0)


SPAN = {c: _span(AUD[c]) for c in ORDER}
LEN = {c: SPAN[c][1] - SPAN[c][0] for c in ORDER}

VO = {}
_prev = 0.0
for c in ORDER:
    st = max(0.20 if not VO else _prev + 0.14, _prev + 0.14)
    VO[c] = round(st, 2)
    _prev = VO[c] + LEN[c]
VEND = {c: VO[c] + LEN[c] for c in ORDER}
DUR_REAL = max(DUR, _prev + 0.35)

# ---------------------------------------------------------------- শট
SHOTS = [(0.0, "hook"), (VO["p2"] - 0.10, "setup"), (VO["p3"] - 0.10, "puzzle"),
         (VO["p3"] + 5.9, "think"), (VO["p3"] + 11.0, "boxes"),
         (VO["p4"] - 0.10, "wrong"), (VO["p5"] - 0.10, "cliff"), (DUR - 2.0, "loop")]
S0 = {k: v for v, k in SHOTS}


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-9:
            cur = s
    return cur[1]


# ---------------------------------------------------------------- হেল্পার
def timer_val(t):
    """কলারের টাইমার — শট অনুযায়ী নামে।"""
    if t < S0["setup"]:
        return 45 - int(t * 1.02)
    if t < S0["puzzle"]:
        return int(39 - (t - S0["setup"]) * 1.05)
    if t < S0["wrong"]:
        return int(33 - (t - S0["puzzle"]) * 0.95)
    if t < S0["cliff"]:
        return int(18 - (t - S0["wrong"]) * 0.54)
    k = clamp((t - S0["cliff"]) / max(0.1, DUR - 2.0 - S0["cliff"]))
    return max(0, int(round(10 * (1 - k))))


def mmss(v):
    v = max(0, int(v))
    return "%02d:%02d" % (v // 60, v % 60)


def shake(t, amp, seed=0.0):
    return (amp * math.sin(t * 37.0 + seed) + amp * 0.6 * math.sin(t * 91.0 + seed * 2),
            amp * math.cos(t * 43.0 + seed) + amp * 0.5 * math.cos(t * 113.0 + seed))


def bunker(t, glow_k=1.0):
    """অন্ধকার কনক্রিট বাঙ্কার — উপরে ঝোলা ল্যাম্প, পাইপ, কেবল।"""
    im = Image.new("RGBA", (W, H), (16, 18, 26, 255))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    # দেয়ালের স্ল্যাব
    for i in range(0, W + 300, 270):
        d.rectangle([i - 40, 0, i + 230, H], fill=(22, 25, 34, 255))
        d.line([(i + 230, 0), (i + 230, H)], fill=(13, 15, 22, 255), width=6)
    for j in range(0, H, 300):
        d.line([(0, j), (W, j)], fill=(13, 15, 22, 255), width=5)
    # পাইপ
    d.rectangle([70, 120, 96, H], fill=(38, 42, 52), outline=(12, 14, 20), width=4)
    d.rectangle([980, 60, 1008, H], fill=(38, 42, 52), outline=(12, 14, 20), width=4)
    d.rectangle([0, 210, W, 250], fill=(34, 38, 48), outline=(12, 14, 20), width=4)
    # ঝোলা কেবল
    for k in range(5):
        x0 = 150 + k * 190
        d.arc([x0, 40, x0 + 300, 320], 200, 340, fill=(30, 33, 42), width=7)
    im.alpha_composite(lay)
    # ল্যাম্পের আলো
    im = K._glow_add(im.convert("RGB"), 540, 210, 760, (120, 156, 210), 0.30 * glow_k).convert("RGBA")
    im = K.dust(im, t, 0.45, (190, 210, 240))
    return im


def hud_timer(im, val, t, cx=214, cy=1700, s=1.0, hot=1.0, label="TIME LEFT"):
    """স্ক্রিনে বড় টাইমার (HUD)।"""
    w2, h2 = 330 * s, 190 * s
    col = (255, 64, 48) if val > 10 else (255, 150, 40)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([cx - w2 / 2, cy - h2 / 2, cx + w2 / 2, cy + h2 / 2],
                        radius=int(20 * s), fill=(8, 8, 12, 235), outline=(74, 74, 88),
                        width=max(3, int(5 * s)))
    K.enl(lay, int(cx - w2 / 2 + 26 * s), int(cy - h2 / 2 + 16 * s), label,
          int(24 * s), (150, 154, 170), 1)
    K.en(lay, (cx, cy - 12 * s), mmss(val), int(96 * s), col, 2)
    im.alpha_composite(lay)
    if hot > 0.05:
        im = K._glow_add(im.convert("RGB"), cx, cy, 300 * s, col, 0.26 * hot).convert("RGBA")
    return im


def collar(im, x, y, s, t, hot=1.0):
    """গলার টাইটানিয়াম কলার (টাইমার আলাদা HUD-তে)।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([x - 132 * s, y - 54 * s, x + 132 * s, y + 54 * s],
              fill=(52, 54, 64), outline=INK, width=max(4, int(8 * s)))
    d.ellipse([x - 116 * s, y - 40 * s, x + 116 * s, y + 40 * s],
              fill=(22, 22, 28), outline=(84, 86, 98), width=max(3, int(5 * s)))
    for sg in (-1, 1):
        d.ellipse([x + sg * 116 * s - 13 * s, y - 36 * s, x + sg * 116 * s + 13 * s, y + 36 * s],
                  fill=(104, 106, 118), outline=INK, width=max(2, int(4 * s)))
    led = (255, 70, 56) if hot > 0.5 else (255, 170, 80)
    r = 9 * s + 1.5 * math.sin(t * 10.0) * s
    d.ellipse([x - r, y + 46 * s - r, x + r, y + 46 * s + r], fill=led)
    im.alpha_composite(lay)
    return K._glow_add(im.convert("RGB"), x, y + 46 * s, 120 * s, led, 0.35).convert("RGBA")


def laser(im, t, target, on=1.0):
    """লেজার বিম + কপালে লাল বিন্দু।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    al = int(255 * clamp(on))
    x1, y1 = target
    d.line([(-60, target[1] - 520), (x1, y1)], fill=(255, 40, 44, int(120 * on)), width=4)
    d.line([(W + 60, target[1] - 300), (x1, y1)], fill=(255, 40, 44, int(90 * on)), width=3)
    im.alpha_composite(lay)
    r = 26 + 5 * math.sin(t * 9.0)
    gl = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([x1 - r * 3, y1 - r * 3, x1 + r * 3, y1 + r * 3],
                               fill=(255, 40, 40, int(90 * on)))
    im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(26)))
    d = ImageDraw.Draw(im)
    d.ellipse([x1 - r * 0.42, y1 - r * 0.42, x1 + r * 0.42, y1 + r * 0.42],
              fill=(255, 90, 80, al))
    d.ellipse([x1 - r * 0.16, y1 - r * 0.16, x1 + r * 0.16, y1 + r * 0.16],
              fill=(255, 245, 240, al))
    return im


def board(im, t, alpha=1.0, mode="riddle", glitch=0.0, start=None):
    """বড় ডিসপ্লে বোর্ড — রিডল / ভুল উত্তর।"""
    x0, y0, x1, y1 = 60, 120, W - 60, 812
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x0 - 16, y0 - 16, x1 + 16, y1 + 16], radius=28,
                        fill=(12, 14, 18, 255), outline=(58, 62, 74), width=6)
    if mode == "error":
        bg = (52, 10, 10)
        edge = (255, 60, 50)
    else:
        bg = (10, 20, 26)
        edge = (86, 200, 220)
    d.rounded_rectangle([x0, y0, x1, y1], radius=20, fill=bg + (250,), outline=edge, width=5)
    # স্ক্যানলাইন
    for yy in range(y0 + 6, y1, 8):
        d.line([(x0 + 6, yy), (x1 - 6, yy)], fill=(255, 255, 255, 10), width=2)
    # সাইকো চোখ (লোগো)
    ex, ey = 132, y0 + 96
    d.ellipse([ex - 56, ey - 38, ex + 56, ey + 38], fill=(16, 18, 22), outline=edge, width=4)
    d.ellipse([ex - 20, ey - 20, ex + 20, ey + 20], fill=(235, 60, 48))
    d.ellipse([ex - 7, ey - 7, ex + 7, ey + 7], fill=(10, 8, 10))
    K.enl(lay, ex + 84, ey - 26, "GAME MASTER", 30, edge, 1)
    K.enl(lay, ex + 84, ey + 12, "PUZZLE 01 / 03", 24, (150, 172, 186), 1)
    # রিডল লেখা
    if mode == "error":
        lines = ["ভুল উত্তর!", "শাস্তি কার্যকর হচ্ছে"]
        cols = [(255, 76, 64), (255, 190, 120)]
        sizes = [66, 54]
        yy = y0 + 240
        for ln, cl, sz in zip(lines, cols, sizes):
            B.draw(lay, (W // 2, yy), ln, sz, cl, weight=800, anchor="ma")
            yy += sz + 46
        K.enl(lay, W // 2 - 150, y1 - 96, "SYSTEM ERROR", 40, (255, 80, 70), 6)
    else:
        lines = ["আমি গতকালের আগে আসি,", "কিন্তু আগামীর পরে যাই।",
                 "আমি সবসময় সত্য বলি, কিন্তু", "মানুষ আমাকে ছুঁলেই মৃত্যু ঘটে।",
                 "তিনটি রূপে একটি বেছে নাও —", "যা চোখে দেখছ, তা সত্য নয়!"]
        yy = y0 + 196
        for li, ln in enumerate(lines):
            t0 = S0["puzzle"] + 0.7 if start is None else start
            a2 = clamp((t - (t0 + li * 0.55)) / 0.35)
            if a2 <= 0:
                continue
            cl = (240, 248, 250) if li < 4 else (255, 208, 96)
            B.draw(lay, (W // 2, yy), ln, 38, cl, weight=800, anchor="ma")
            yy += 76
            if li == 3:
                yy += 10
    sy = y0 + ((t * 190) % (y1 - y0))
    d.line([(x0 + 6, sy), (x1 - 6, sy)], fill=(150, 240, 255, 90), width=4)
    if alpha < 0.999:
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
    im.alpha_composite(lay)
    if glitch > 0.02:
        dx = int(14 * glitch * math.sin(t * 60))
        band = im.crop((0, y0, W, y1)).convert("RGB")
        im.paste(ImageChops.offset(band, dx, 0), (0, y0))
    return im


def mini_riddle(im, t, x0=566, y0=520, x1=1050, y1=1010):
    """ছোট রিডল-প্যানেল — ধাঁধা স্ক্রিনে ধরে রাখে (রিটেনশন)।"""
    lines = ["আমি গতকালের আগে আসি,", "কিন্তু আগামীর পরে যাই।",
             "আমি সবসময় সত্য বলি, কিন্তু", "মানুষ আমাকে ছুঁলেই মৃত্যু ঘটে।",
             "তিনটি রূপে একটি বেছে নাও —", "যা চোখে দেখছ, তা সত্য নয়!"]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x0, y0, x1, y1], radius=16, fill=(8, 16, 20, 232),
                        outline=(86, 200, 220), width=4)
    d.ellipse([x0 + 18, y0 + 20, x0 + 46, y0 + 48], fill=(235, 60, 48))
    K.enl(lay, x0 + 58, y0 + 22, "PUZZLE 01 / 03", 20, (120, 216, 236), 1)
    beat = int(t * 1.6) % 6
    for li, ln in enumerate(lines):
        col = (255, 208, 96) if li == beat else (232, 240, 246)
        if li >= 4 and li != beat:
            col = (240, 210, 150)
        B.draw(lay, ((x0 + x1) // 2, y0 + 96 + li * 66), ln, 26, col, weight=700, anchor="ma")
    im.alpha_composite(lay)
    return im


def glass_box(im, cx, cy, w2, h2, kind, t, on=0.0, hot=0.0):
    """কাঁচের বাক্স — আগুন / পানি / গ্যাস।"""
    col = {"fire": (255, 132, 40), "water": (70, 170, 255), "gas": (120, 240, 110)}[kind]
    # চেইন
    d = ImageDraw.Draw(im)
    for sg in (-1, 1):
        for k in range(int(h2 / 26)):
            yy = cy - h2 - k * 26
            if yy < 120:
                break
            d.ellipse([cx + sg * w2 * 0.66 - 7, yy - 9, cx + sg * w2 * 0.66 + 7, yy + 9],
                      outline=(120, 124, 136), width=3)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(lay)
    inner = [cx - w2, cy - h2, cx + w2, cy + h2]
    dd.rounded_rectangle(inner, radius=16, fill=col + (34,), outline=(196, 210, 220), width=5)
    dd.line([(cx - w2 + 10, cy - h2 + 12), (cx - w2 + 40, cy + h2 - 10)],
            fill=(255, 255, 255, 40), width=8)
    # ভেতরের পদার্থ
    a = clamp(on)
    if kind == "water":
        top = cy + h2 - (2 * h2) * a
        dd.rectangle([cx - w2 + 6, top, cx + w2 - 6, cy + h2 - 6], fill=(46, 120, 210, 235))
        for k in range(3):
            yy2 = top + 20 + k * 34 + 5 * math.sin(t * 2 + k)
            dd.arc([cx - w2 + 30, yy2, cx + w2 - 30, yy2 + 26], 200, 340,
                   fill=(170, 220, 255, 200), width=5)
    elif kind == "fire":
        for k in range(7):
            fx = cx - w2 + 26 + k * (2 * w2 - 52) / 6
            fh = (h2 * 0.7) * a * (0.55 + 0.45 * math.sin(t * 9 + k * 1.7))
            dd.polygon([(fx - 22, cy + h2 - 10), (fx, cy + h2 - 10 - fh), (fx + 22, cy + h2 - 10)],
                       fill=(255, int(140 + 40 * math.sin(t * 7 + k)), 40, 235))
        dd.rectangle([cx - w2 + 6, cy + h2 - 30, cx + w2 - 6, cy + h2 - 6], fill=(120, 40, 20, 220))
    else:
        dd.rectangle([cx - w2 + 6, cy - h2 + 6, cx + w2 - 6, cy + h2 - 6], fill=(70, 190, 90, 90))
        for k in range(9):
            px = cx - w2 + 24 + (k * 97) % (2 * w2 - 48)
            py = cy - h2 + 30 + ((k * 137 + int(t * 40)) % (2 * h2 - 60))
            dd.ellipse([px - 13, py - 13, px + 13, py + 13], fill=(150, 250, 130, 160))
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), cx, cy, 300, col, 0.28 + 0.5 * hot).convert("RGBA")
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([cx - w2, cy - h2, cx + w2, cy + h2], radius=16,
                        outline=(210, 226, 234) + (255,), width=5)
    # লেবেল
    lab = {"fire": "আগুন", "water": "পানি", "gas": "বিষাক্ত গ্যাস"}[kind]
    B.draw(im, (cx, cy + h2 + 26), lab, 40, (238, 244, 250), weight=800, anchor="ma")
    return im


def chair(im, x, ground, s=1.0):
    """ধাতব চেয়ার।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    metal = (58, 62, 72)
    d.rectangle([x - 150 * s, ground - 430 * s, x + 150 * s, ground - 360 * s],
                fill=metal, outline=INK, width=6)
    d.rectangle([x - 150 * s, ground - 900 * s, x + 150 * s, ground - 820 * s],
                fill=metal, outline=INK, width=6)
    for sg in (-1, 1):
        d.rectangle([x + sg * 140 * s - 12 * s, ground - 900 * s,
                     x + sg * 140 * s + 12 * s, ground], fill=(44, 48, 58), outline=INK, width=5)
    d.rectangle([x - 160 * s, ground - 60 * s, x + 160 * s, ground - 34 * s],
                fill=(40, 44, 52), outline=INK, width=5)
    im.alpha_composite(lay)
    return im


def spikes(im, t, prog):
    """সিলিং থেকে নামা স্পাইক-প্লেট।"""
    yb = -380 + prog * 1560
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([40, yb - 300, W - 40, yb], fill=(40, 44, 54), outline=INK, width=8)
    for k in range(9):
        xx = 96 + k * 112
        d.polygon([(xx - 44, yb), (xx, yb + 150), (xx + 44, yb)], fill=(150, 156, 170),
                  outline=INK, width=5)
        d.polygon([(xx - 16, yb), (xx, yb + 120), (xx + 8, yb)], fill=(214, 220, 232))
    for sg in (-1, 1):
        d.rectangle([150 + (0 if sg < 0 else W - 330), yb - 300, 180 + (0 if sg < 0 else W - 330), yb],
                    fill=(70, 74, 86), outline=INK, width=5)
    im.alpha_composite(lay)
    return im


def red_grade(im, k):
    if k <= 0.01:
        return im
    rgb = im.convert("RGB")
    r, g, b = rgb.split()
    r = r.point(lambda v: min(255, int(v * (1 + 0.55 * k))))
    g = g.point(lambda v: int(v * (1 - 0.45 * k)))
    b = b.point(lambda v: int(v * (1 - 0.35 * k)))
    out = Image.merge("RGB", (r, g, b))
    ov = Image.new("RGB", out.size, (150, 12, 8))
    return Image.blend(out, ov, 0.22 * k).convert("RGBA")


# ---------------------------------------------------------------- শট ফাংশন
def shot_hook(t):
    tt = t
    im = Image.new("RGBA", (W, H), (7, 7, 10, 255))
    im = K._glow_add(im.convert("RGB"), 540, 640, 780, (40, 28, 34), 0.40).convert("RGBA")
    z = 1.0 + 0.04 * K.ease(clamp(tt / 5.0))
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=1884, scale=2.20,
                 tint=(255, 186, 168), tint_k=0.18, hit_at=(540, 300), cool=(88, 88, 118),
                 eyes=0.75 * K.blink(t, 0.3, 2.2), brow=-0.55, mouth=0.20, mshape="OO",
                 tilt=0.02, turn=0.0, head_drop=4, breath=0.6 + 0.4 * math.sin(t * 3.4),
                 sweat=0.5, sweat_ph=t * 1.4, sway=1.0 * math.sin(t * 1.2),
                 arm_l=(6, 10), arm_r=(-6, 10), fist_l=0.25, fist_r=0.25, shadow=0.0)
    im = collar(im, 540, 1884 - 485 * 2.20, 0.66, t, hot=1.0)
    im = laser(im, t, (540, 438), on=clamp((t - 0.20) / 0.35))
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    B.draw(im, (W // 2, 118), "শুরু হচ্ছে", 44, (255, 96, 84), weight=800, anchor="ma")
    dx, dy = shake(t, 3.2 if t < 6.0 else 1.2)
    return cam(im, 1.0, 540 + dx, 900 + dy)


def shot_setup(t):
    tt = t - S0["setup"]
    im = bunker(t)
    im = board(im, t, alpha=clamp((tt - 0.35) / 0.5), mode="riddle", start=S0["setup"] + 0.70)
    im = glass_box(im, 236, 986, 128, 140, "fire", t, on=1.0)
    im = glass_box(im, 540, 986, 128, 140, "water", t, on=0.72)
    im = glass_box(im, 844, 986, 128, 140, "gas", t, on=1.0)
    im = chair(im, 540, 1930, 0.94)
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=1900, scale=0.92,
                 tint=(190, 214, 255), tint_k=0.14, hit_at=(540, 200), cool=(86, 96, 130),
                 eyes=0.9 * K.blink(t, 0.6, 3.0), brow=-0.35, mouth=0.12, mshape="OO",
                 tilt=0.05, turn=0.0, head_drop=10, breath=0.6 + 0.4 * math.sin(t * 2.6),
                 sweat=0.45, sweat_ph=t, sway=1.4 * math.sin(t * 0.9),
                 arm_l=(16, 22), arm_r=(-16, 22), fist_l=0.5, fist_r=0.5, shadow=0.0)
    im = collar(im, 540, 1900 - 485 * 0.92, 0.276, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    return cam(im, 1.02 + 0.05 * K.ease(tt / 5.0), 540, 1040)


def shot_puzzle(t):
    tt = t - S0["puzzle"]
    im = bunker(t, 0.7)
    im = board(im, t, alpha=1.0, mode="riddle", glitch=0.25 if tt < 0.5 else 0.06)
    # বোর্ডের নিচে রায়ানের মাথা
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=2010, scale=0.90,
                 tint=(150, 200, 240), tint_k=0.16, hit_at=(540, 900), cool=(70, 84, 120),
                 eyes=0.85 * K.blink(t, 0.4, 2.6), brow=-0.5, mouth=0.1, mshape="OO",
                 tilt=0.04, turn=0.0, head_drop=4, breath=0.5 + 0.5 * math.sin(t * 2.2),
                 sweat=0.55, sweat_ph=t * 1.2, sway=1.0 * math.sin(t * 1.1),
                 arm_l=(8, 12), arm_r=(-8, 12), fist_l=0.3, fist_r=0.3, shadow=0.0)
    im = collar(im, 540, 2010 - 485 * 0.90, 0.270, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    return cam(im, 1.02 + 0.06 * K.ease(tt / 6.0), 540, 950)


def shot_think(t):
    tt = t - S0["think"]
    im = bunker(t, 0.55)
    im = K._glow_add(im.convert("RGB"), 800, 700, 520, (70, 130, 210), 0.22).convert("RGBA")
    im = K.actor(im, cel.CHAR["ryan"], x=470, ground=2000, scale=1.52,
                 tint=(160, 206, 255), tint_k=0.16, hit_at=(760, 720), cool=(78, 92, 132),
                 eyes=0.55 * K.blink(t, 0.2, 1.6), brow=-0.6, mouth=0.06, mshape="OO",
                 tilt=0.10 + 0.02 * math.sin(t * 4.0), turn=0.18, head_drop=6,
                 breath=0.7 + 0.3 * math.sin(t * 3.0), sweat=0.75, sweat_ph=t * 1.6,
                 sway=1.8 * math.sin(t * 1.5),
                 arm_l=(26, 44), arm_r=(-40, 66), fist_l=0.55, fist_r=0.7, shadow=0.5)
    im = collar(im, 494, 2000 - 485 * 1.52, 0.456, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    im = mini_riddle(im, t)
    dx, dy = shake(t, 1.6)
    return cam(im, 1.03 + 0.05 * K.ease(tt / 5.0), 560 + dx, 1120 + dy)


def shot_boxes(t):
    tt = t - S0["boxes"]
    im = bunker(t, 0.6)
    im = glass_box(im, 240, 780, 150, 190, "fire", t, on=1.0, hot=0.15)
    im = glass_box(im, 540, 780, 150, 190, "water", t, on=0.86, hot=0.55 + 0.25 * math.sin(t * 3))
    im = glass_box(im, 840, 780, 150, 190, "gas", t, on=1.0, hot=0.1)
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=2010, scale=0.95,
                 tint=(150, 196, 240), tint_k=0.16, hit_at=(540, 780), cool=(74, 88, 124),
                 eyes=0.95 * K.blink(t, 0.5, 2.0), brow=-0.2, mouth=0.14, mshape="OO",
                 tilt=0.06, turn=0.0, head_drop=-2, breath=0.5 + 0.5 * math.sin(t * 2.4),
                 sweat=0.5, sweat_ph=t, sway=0.9 * math.sin(t * 1.0),
                 arm_l=(10, 16), arm_r=(-10, 16), fist_l=0.35, fist_r=0.35, shadow=0.0)
    im = collar(im, 540, 2010 - 485 * 0.95, 0.285, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    # পানির দিকে লেজার-লক্ষ্য
    a = clamp((tt - 2.2) / 0.5)
    if a > 0:
        im = laser(im, t, (540, 780), on=0.85 * a)
        B.draw(im, (W // 2, 300), "পানির অপর নাম জীবন…", 44, (200, 236, 255),
               weight=800, anchor="ma")
    return cam(im, 1.02 + 0.05 * K.ease(tt / 3.0), 540, 1020)


def shot_wrong(t):
    tt = t - S0["wrong"]
    reach = clamp(tt / 1.05)
    press = clamp((tt - 0.80) / 0.22)
    im = bunker(t, 1.0)
    im = board(im, t, alpha=1.0, mode="error" if press > 0.55 else "riddle",
               glitch=0.7 * press, start=S0["setup"] + 0.70)
    im = glass_box(im, 236, 1020, 122, 132, "fire", t, on=1.0, hot=0.1 * press)
    im = glass_box(im, 540, 1020, 122, 132, "water", t, on=0.9, hot=0.5 + 0.5 * press)
    im = glass_box(im, 844, 1020, 122, 132, "gas", t, on=1.0, hot=0.1 * press)
    # পানির বাক্সে ধাক্কা / ফাটল
    if press > 0:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for k, rr in enumerate((46, 92, 150)):
            a2 = press * (1.0 - k * 0.3)
            d.ellipse([540 - rr * 1.9, 1020 - rr * 1.6, 540 + rr * 1.9, 1020 + rr * 1.6],
                      outline=(255, 86, 66, int(215 * a2)), width=7)
        for k in range(5):
            ang = -0.9 + k * 0.45
            d.line([(540, 1020), (540 + math.cos(ang) * 118, 1020 + math.sin(ang) * 128)],
                   fill=(255, 180, 170, int(210 * press)), width=4)
        im.alpha_composite(lay)
    im = chair(im, 540, 1960, 0.9)
    # হাত বাড়ানো → ধাক্কা → ছিটকে পড়া
    ax = -34 - 10 * press
    ay = 62 + 14 * press
    im = K.actor(im, cel.CHAR["ryan"], x=470 - 18 * press, ground=1900, scale=0.95,
                 tint=(255, 168, 158) if press > 0.5 else (180, 208, 255), tint_k=0.18,
                 hit_at=(540, 200), cool=(84, 76, 110),
                 eyes=1.0 * K.blink(t, 0.7, 2.0), brow=0.15 - 0.95 * press,
                 mouth=0.30 + 0.20 * press, mshape="OO",
                 tilt=0.10 - 0.26 * press, turn=-0.08 - 0.12 * press,
                 head_drop=-4 - 6 * press,
                 breath=0.8 + 0.2 * math.sin(t * 3.4) + 0.5 * press * math.sin(t * 9),
                 sweat=0.85, sweat_ph=t * 2.0, sway=1.6 * math.sin(t * 1.8),
                 arm_l=(34 + 8 * press, 46 + 12 * press), arm_r=(ax, ay),
                 fist_l=0.55 + 0.3 * press, fist_r=0.9, shadow=0.0)
    im = collar(im, 470 - 18 * press, 1900 - 485 * 0.95, 0.285, t)
    if press > 0:
        im = red_grade(im, press * (0.38 + 0.14 * math.sin(t * 11.0)))
        # সাইরেন বার
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        al2 = int(46 * press * (0.6 + 0.4 * math.sin(t * 12.0)))
        d.rectangle([0, 0, W, H], fill=(255, 30, 20, max(0, al2)))
        im.alpha_composite(lay)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    dx, dy = shake(t, 2.0 + 10.0 * press)
    push = 0.03 * clamp((tt - 1.3) / 4.0)
    return cam(im, 1.03 + 0.09 * press + push, 540 + dx, 1080 + dy)


def shot_cliff(t):
    tt = t - S0["cliff"]
    prog = K.ease(clamp(tt / max(0.2, (DUR - 2.0 - S0["cliff"]))))
    im = bunker(t, 0.45)
    im = spikes(im, t, prog)
    im = chair(im, 540, 1930, 0.94)
    im = K.actor(im, cel.CHAR["ryan"], x=520, ground=1900, scale=1.02,
                 tint=(255, 150, 140), tint_k=0.22, hit_at=(520, 1210), cool=(96, 66, 96),
                 eyes=1.0 * K.blink(t, 0.1, 0.9), brow=-0.85, mouth=0.44, mshape="AA",
                 tilt=0.16, turn=0.05, head_drop=-8,
                 breath=1.0 + 0.6 * math.sin(t * 7.0), sweat=1.0, sweat_ph=t * 3.0,
                 sway=2.6 * math.sin(t * 3.2),
                 arm_l=(34, 40), arm_r=(-34, 40), fist_l=0.85, fist_r=0.85, shadow=0.0)
    im = collar(im, 520, 1900 - 485 * 1.02, 0.306, t, hot=1.0)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for k in range(26):
        px = (k * 173 + int(t * 60)) % W
        py = int((k * 311 + t * (150 + (k % 5) * 60)) % 1700)
        d.rectangle([px, py, px + 6, py + 12], fill=(190, 170, 160, 90))
    im.alpha_composite(lay)
    im = red_grade(im, 0.22 + 0.18 * prog)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([150, 190, 930, 310], radius=18, fill=(10, 8, 10, 190))
    B.draw(lay, (W // 2, 214), "শেষ ১০ সেকেন্ড", 56, (255, 96, 82), weight=800, anchor="ma")
    im.alpha_composite(lay)
    im = hud_timer(im, timer_val(t), t, cx=846, cy=436, s=0.88, hot=1.0)
    dx, dy = shake(t, 4.0 + 9.0 * prog, seed=1.3)
    return cam(im, 1.02 + 0.10 * prog, 520 + dx, 1020 + dy)


def shot_loop(t):
    tt = t - (DUR - 2.0)
    if tt < 0.14:
        return Image.new("RGBA", (W, H), (255, 255, 255, 255))
    return shot_hook(0.0)


def cam(im, zoom, cx, cy):
    if abs(zoom - 1.0) < 1e-6 and abs(cx - W / 2) < 1e-6 and abs(cy - H / 2) < 1e-6:
        return im
    cw, chh = W / zoom, H / zoom
    x0 = min(max(cx - cw / 2, 0), W - cw)
    y0 = min(max(cy - chh / 2, 0), H - chh)
    return im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + chh))).resize((W, H), Image.LANCZOS)


SHOT_FN = {"hook": shot_hook, "setup": shot_setup, "puzzle": shot_puzzle,
           "think": shot_think, "boxes": shot_boxes, "wrong": shot_wrong,
           "cliff": shot_cliff, "loop": shot_loop}

# ---------------------------------------------------------------- ক্যাপশন
CAPS = [
    (0.10, VO["p2"] - 0.15, "৪৫ সেকেন্ডে উত্তর না দিলে মাথা ধড় থেকে আলাদা", ["৪৫"], []),
    (S0["setup"], S0["puzzle"], "রায়ান — দেশের এক নম্বর কোড-ব্রেকার", ["কোড-ব্রেকার"], []),
    (S0["puzzle"], S0["think"], "গেম-মাস্টারের ধাঁধা: তিনটি রূপ, একটি বেছে নাও", ["ধাঁধা"], []),
    (S0["think"], S0["boxes"], "গতকালের আগে… কিন্তু আগামীর পরে?", ["গতকালের"], []),
    (S0["boxes"], S0["wrong"], "আগুন · পানি · বিষাক্ত গ্যাস", ["পানি"], []),
    (S0["wrong"] + 0.55, S0["cliff"], "ভুল উত্তর — শাস্তি কার্যকর হচ্ছে", ["ভুল"], ["শাস্তি"]),
    (S0["cliff"], DUR - 2.1, "শেষ ১০ সেকেন্ড — আসল উত্তরটা কী?", ["১০"], []),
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
                    plain = wd.strip("—,.!?“”")
                    col = GOLD if any(plain and plain in k for k in yk) else (252, 250, 248)
                    if any(plain and plain in k for k in rk):
                        col = (255, 120, 96)
                    B.draw(lay, (xx, y), wd, size, col, weight=800, anchor="la")
                    xx += B.width(wd, size) + gap
            im.alpha_composite(lay)
    return im


# ---------------------------------------------------------------- ফ্রেম
def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.42).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    return im


# ---------------------------------------------------------------- অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(11)
    mix = np.zeros(n, np.float32)
    # টেনশন ড্রোন
    mix += (0.070 * np.sin(2 * np.pi * 55 * t) + 0.045 * np.sin(2 * np.pi * 82.5 * t)
            + 0.028 * np.sin(2 * np.pi * 110 * t * 1.003)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(1200) / 1200, mode="same") * 0.10).astype(np.float32)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            return
        m = min(len(sig), n - j)
        if m > 0:
            mix[j:j + m] += (sig[:m] * gain).astype(np.float32)

    # লেজার অন (হুক)
    ln = int(0.9 * SR)
    x = np.arange(ln) / SR
    buzz = (np.sin(2 * np.pi * 2400 * x) * 0.10 + np.sin(2 * np.pi * 3400 * x) * 0.05) * np.exp(-x * 7)
    add(buzz, 0.25, 1.0)
    # কলারের বিপ বিপ (হুক)
    for k in range(6):
        at = 0.6 + k * 0.5
        ln2 = int(0.12 * SR)
        x2 = np.arange(ln2) / SR
        beep = np.sin(2 * np.pi * 1180 * x2) * np.exp(-x2 * 16) * 0.16
        add(beep, at)
    # বোর্ড অন (সেটআপ)
    ln3 = int(1.2 * SR)
    x3 = np.arange(ln3) / SR
    sweep = (np.sin(2 * np.pi * np.cumsum(120 * (4.0 ** (x3 / 1.2))) / SR)
             * np.exp(-x3 * 1.6) * 0.14)
    add(sweep, S0["setup"] + 0.45)
    # ঘড়ির টিক (পুরো ধাঁধা)
    bt = S0["puzzle"]
    while bt < S0["wrong"]:
        ln4 = int(0.05 * SR)
        x4 = np.arange(ln4) / SR
        tk = np.sin(2 * np.pi * 2600 * x4) * np.exp(-x4 * 90) * 0.13
        add(tk, bt)
        bt += 0.5
    # পানির হুইসেল (বাক্স শট)
    ln5 = int(0.7 * SR)
    x5 = np.arange(ln5) / SR
    drop = np.sin(2 * np.pi * (900 + 700 * np.exp(-x5 * 6)) * x5) * np.exp(-x5 * 4) * 0.10
    add(drop, S0["boxes"] + 2.3)
    # বাটন ক্লিক + বাজার
    ln6 = int(0.10 * SR)
    x6 = np.arange(ln6) / SR
    add(np.sin(2 * np.pi * 720 * x6) * np.exp(-x6 * 60) * 0.30, S0["wrong"] + 0.85)
    ln7 = int(1.5 * SR)
    x7 = np.arange(ln7) / SR
    buzz2 = (np.sign(np.sin(2 * np.pi * 148 * x7)) * 0.16 * np.exp(-x7 * 1.4)
             + np.sin(2 * np.pi * 92 * x7) * 0.12 * np.exp(-x7 * 1.0))
    add(buzz2, S0["wrong"] + 0.92)
    # ধাতব ঘর্ষণ (স্পাইক)
    ln8 = int((DUR - 2.0 - S0["cliff"]) * SR)
    x8 = np.arange(ln8) / SR
    grind = (np.convolve(rng.standard_normal(ln8), np.ones(160) / 160, mode="same")
             * (0.22 + 0.28 * (x8 / max(0.1, ln8 / SR))))
    grind += np.sin(2 * np.pi * 38 * x8) * 0.10 * (x8 / max(0.1, ln8 / SR))
    add(grind, S0["cliff"])
    # হার্টবিট (শেষ ২০ সেকেন্ড জুড়ে দ্রুত)
    bt = S0["boxes"]
    rate = 0.78
    while bt < DUR - 2.2:
        for off, g2 in ((0.0, 1.0), (0.18, 0.6)):
            ln9 = int(0.17 * SR)
            x9 = np.arange(ln9) / SR
            hb = np.sin(2 * np.pi * 56 * x9) * np.exp(-x9 * 26) * 0.55 * g2
            add(hb, bt + off)
        rate = max(0.34, rate - 0.012)
        bt += rate
    # রাইজার → লুপ
    ln10 = int(1.9 * SR)
    x10 = np.arange(ln10) / SR
    fr = 110 * (1700 / 110) ** (x10 / 1.9)
    rs = np.sin(2 * np.pi * np.cumsum(fr) / SR) * (x10 / 1.9) ** 2.2 * 0.20
    add(rs, DUR - 2.3)
    # ডাকিং + VO
    duck = np.ones(n, np.float32)
    for c in ORDER:
        a0, a1 = VO[c] - 0.14, VEND[c] + 0.18
        duck -= 0.55 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.42, 1.0)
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
    p = os.path.join(BUILD, "pd-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_pd.mp4")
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
    _encode(os.path.join(BUILD, "puzzle-story.mp4"), None, mix)


def preview(sec=18.0):
    mix = build_audio()
    wv = os.path.join(BUILD, "_pd_preview.wav")
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "puzzle-preview.mp4"), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/pdq", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/pdq/f%02d.png" % i)
    print("qa ok")


def thumb():
    base = shot_hook(1.15).convert("RGB")
    crop = base.crop((236, 56, 844, 1136)).resize((W, H), Image.LANCZOS)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(7):
        a2 = i / 7.0
        d.rectangle([0, 1380 + i * 80, W, 1460 + i * 80], fill=(6, 4, 8, int(38 + 30 * a2)))
    lay = lay.filter(ImageFilter.GaussianBlur(6))
    crop = Image.alpha_composite(crop.convert("RGBA"), lay)
    B.draw(crop, (W // 2, 1480), "উত্তর ভুল = মৃত্যু", 96, (255, 74, 60), weight=800, anchor="ma")
    B.draw(crop, (W // 2, 1610), "৪৫ সেকেন্ড! (Part 1)", 66, (255, 250, 246), weight=800, anchor="ma")
    B.draw(crop, (W // 2, 1712), "কমেন্টে লেখো — আসল উত্তর কী?", 44, (255, 208, 96),
           weight=700, anchor="ma")
    crop.convert("RGB").save(os.path.join(BUILD, "puzzle-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO:", {k: (round(v, 2), round(VEND[k], 2)) for k, v in VO.items()}, "end", round(_prev, 2))
    if cmd == "qa":
        qa()
    elif cmd == "thumb":
        thumb()
    elif cmd == "preview":
        preview()
    else:
        render()
