"""pf3_film.py — "কাঁচের তারের গোপন রহস্য! বেঁচে ফিরল কি ফারহান? (Part 3 - The Final Twist)".

45s · 1080x1920 · 24fps · সিমলেস লুপ।
শট: hack → bend → smash → case → mirror → loop।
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
import pf2_film as P2
from dd_film import clamp, ff, vignette

W, H = P.W, P.H
FPS, SR = P.FPS, P.SR
DUR = 45.0
NFR = int(DUR * FPS)
BUILD = P.BUILD
ROOT = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(os.path.dirname(P.ASSETS), "pf3")

INK, RED, GOLD, CYAN = P.INK, P.RED, P.GOLD, P.CYAN
ACID = (110, 246, 176)

cel.CHAR["farhan"] = dict(
    skin=(214, 164, 122), hair=(32, 26, 28), shirt=(238, 240, 244),
    pant=(54, 58, 70), shoe=(30, 30, 36), style="short", beard=(54, 42, 38),
)
FAR = cel.CHAR["farhan"]

ORDER = ["q1", "q2", "q3", "q4", "q5"]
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

S0 = {"hack": 0.0, "bend": VO["q2"] - 0.30, "smash": VO["q3"] - 0.20,
      "case": VO["q4"] - 0.35, "mirror": 31.60, "loop": 42.30}
CRACK = S0["smash"] + 0.22          # কাঁচ ভাঙা
ZERO = CRACK + 0.20                 # টাইমার ০০:০০
OPEN = S0["case"] + 0.70            # ব্রিফকেস খোলে
RING = S0["case"] + 0.95            # ফোন বাজে
CARD = 39.10                        # TEST COMPLETED
SHOTS = [(S0[k], k) for k in ("hack", "bend", "smash", "case", "mirror", "loop")]


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-9:
            cur = s
    return cur[1]


def tval(t):
    if t >= ZERO:
        return 0
    if t < 6.6:
        return max(6, 7 - int(t / 6.6 * 1.01))
    return max(1, 6 - int((t - 6.6) / max(0.2, S0["smash"] - 6.6) * 5.01))


# ---------------------------------------------------------------- প্রপ
def wire(im, x, y0, y1, bow=0.0, bowy=0.5, w=46, a=1.0, red=0.0, redpos=0.5, broken=0.0, t=0.0):
    """স্বচ্ছ কাঁচের ফাইবার — বাঁকালে ভেতরে লাল লেজার।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    n = 46
    pts = []
    for i in range(n + 1):
        u = i / n
        y = y0 + (y1 - y0) * u
        off = bow * math.exp(-((u - bowy) / 0.17) ** 2)
        pts.append((x + off, y))
    if broken > 0.01:
        cut = int(len(pts) * 0.52)
        pts = pts[:cut]
    d.line(pts, fill=(196, 240, 255, int(16 * a)), width=w, joint="curve")
    d.line(pts, fill=(210, 246, 255, int(22 * a)), width=int(w * 0.62), joint="curve")
    d.line(pts, fill=(240, 252, 255, int(52 * a)), width=int(w * 0.26), joint="curve")
    for dx in (-w // 2 + 3, w // 2 - 3):
        d.line([(px + dx, py) for (px, py) in pts], fill=(228, 250, 255, int(165 * a)), width=4)
    d.line(pts, fill=(255, 255, 255, int(105 * a)), width=3)
    if red > 0.02:
        for j in range(7):
            u = redpos + (j - 3) * 0.028
            k = int(clamp(u) * (len(pts) - 1))
            px, py = pts[k]
            r = 7 + 5 * abs(math.sin(t * 14.0 + j))
            d.ellipse([px - r, py - r, px + r, py + r], fill=(255, 60, 50, int(235 * red)))
    im.alpha_composite(lay)
    if red > 0.02:
        u = clamp(redpos)
        px = x + bow * math.exp(-((u - bowy) / 0.17) ** 2)
        py = y0 + (y1 - y0) * u
        im = K._glow_add(im.convert("RGB"), px, py, 190, (255, 60, 45), 0.55 * red).convert("RGBA")
    return im


def detbox(im, cx, cy, t, hot=1.0):
    """ডিটোনেটর বক্স (তার দুটো এর ভেতরে ঢোকে)।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    x0, y0, x1, y1 = cx - 210, cy - 78, cx + 210, cy + 78
    d.rounded_rectangle([x0 - 10, y0 - 10, x1 + 10, y1 + 10], radius=18, fill=(16, 16, 20, 255),
                        outline=INK, width=7)
    d.rounded_rectangle([x0, y0, x1, y1], radius=14, fill=(44, 46, 56), outline=INK, width=6)
    d.rounded_rectangle([x0 + 16, y0 + 18, x0 + 190, y0 + 66], radius=8, fill=(16, 6, 10),
                        outline=(90, 40, 40), width=3)
    K.enl(lay, x0 + 26, y0 + 28, "PULSE DETONATOR", 20, (150, 154, 170), 1)
    for j in range(2):
        gx = cx + 40 + j * 90
        d.ellipse([gx - 20, y0 + 22, gx + 20, y0 + 62], fill=(28, 30, 36),
                  outline=(86, 90, 104), width=4)
        d.ellipse([gx - 9, y0 + 33, gx + 9, y0 + 51],
                  fill=(255, 60, 48) if j == 0 else (60, 210, 150))
    for sx, sy in ((x0 + 22, y1 - 26), (x1 - 22, y1 - 26)):
        d.ellipse([sx - 6, sy - 6, sx + 6, sy + 6], fill=(92, 96, 110))
    led = (255, 60, 48) if tval(t) > 0 else (60, 210, 150)
    r = 10 + 4 * math.sin(t * 12.0)
    d.ellipse([x1 - 56 - r, y1 - 44 - r, x1 - 56 + r, y1 - 44 + r], fill=led)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), cx, cy - 6, 300,
                     (255, 60, 45) if tval(t) > 0 else (70, 220, 160), 0.30 * hot).convert("RGBA")
    return im


def fingers(im, x, y, w=1.0, side=1, a=1.0, col=(216, 166, 124)):
    """তার চেপে ধরা দুই আঙুল (বুড়ো আঙুল + তর্জনী), হাত পাশ থেকে।"""
    if a <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    sk = col + (int(255 * a),)
    sk2 = (194, 144, 106, int(235 * a))

    def cap(x0, y0, x1, y1, wid, fill, outline=True):
        if outline:
            d.line([(x0, y0), (x1, y1)], fill=INK, width=int(wid + 12))
            r = (wid + 12) / 2
            d.ellipse([x0 - r, y0 - r, x0 + r, y0 + r], fill=INK)
            d.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=INK)
        d.line([(x0, y0), (x1, y1)], fill=fill, width=int(wid))
        r = wid / 2
        d.ellipse([x0 - r, y0 - r, x0 + r, y0 + r], fill=fill)
        d.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=fill)

    px = x + side * 196
    # হাতের তালু (পেছনে)
    cap(px + 30 * side, y + 6, px - 46 * side, y + 6, 112, sk)
    # তর্জনী (উপর থেকে)
    cap(x + side * 150, y - 108, x + side * 10, y - 26, 54, sk)
    # বুড়ো আঙুল (নিচ থেকে)
    cap(x + side * 140, y + 104, x + side * 8, y + 24, 58, sk)
    # নখ + ভাঁজ
    for (ex, ey) in ((x + side * 18, y - 26), (x + side * 16, y + 24)):
        d.ellipse([ex - 9, ey - 9, ex + 9, ey + 9], fill=(246, 214, 190, int(240 * a)))
    d.line([(x + side * 96, y - 86), (x + side * 70, y - 62)], fill=sk2, width=5)
    d.line([(x + side * 96, y + 82), (x + side * 70, y + 58)], fill=sk2, width=5)
    im.alpha_composite(lay)
    return im


def shards(im, t, k, x, y):
    a = clamp(k)
    if a <= 0.02:
        return im
    rng = np.random.default_rng(7)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for j in range(26):
        ang = rng.uniform(-2.9, -0.25)
        sp = rng.uniform(120, 520)
        px = x + math.cos(ang) * sp * a
        py = y + math.sin(ang) * sp * a + 900 * a * a
        r = rng.uniform(7, 22)
        rot = rng.uniform(0, 3)
        pts = []
        for q in range(3):
            aa = rot + q * 2.1
            pts.append((px + math.cos(aa) * r, py + math.sin(aa) * r * 0.8))
        d.polygon(pts, fill=(226, 250, 255, int(235 * (1 - 0.5 * a))),
                  outline=(255, 255, 255, int(170 * (1 - a))))
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, y, 230, (210, 245, 255), 0.38 * (1 - a * 0.6)).convert("RGBA")
    return im


def case_open(im, t, cx, cy, k=0.0, lid=0.0):
    """খোলা ব্রিফকেস — ভেতরে আয়না + স্যাটেলাইট ফোন (টাকা নেই)।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    bw, bh = 430, 236
    x0, y0 = cx - bw // 2, cy - bh // 2
    x1, y1 = x0 + bw, y0 + bh
    # নিচের ক্রেট
    d.rounded_rectangle([x0 + 20, y1 + 2, x1 - 20, y1 + 140], radius=10, fill=(48, 40, 32),
                        outline=INK, width=7)
    for j in range(2):
        d.line([(x0 + 30, y1 + 40 + j * 50), (x1 - 30, y1 + 40 + j * 50)],
               fill=(34, 28, 22), width=8)
    # বডি
    d.rounded_rectangle([x0 - 6, y0 - 6, x1 + 6, y1 + 6], radius=16, fill=(24, 20, 18),
                        outline=INK, width=8)
    d.rounded_rectangle([x0, y0, x1, y1], radius=12, fill=(74, 56, 40), outline=INK, width=6)
    d.rectangle([x0 + 10, y0 + 12, x1 - 10, y0 + 22], fill=(148, 118, 74))
    d.rectangle([x0 + 10, y1 - 24, x1 - 10, y1 - 14], fill=(148, 118, 74))
    for lx in (x0 + 44, x1 - 44):
        d.rounded_rectangle([lx - 18, y0 + 4, lx + 18, y0 + 30], radius=6, fill=(120, 124, 136),
                            outline=INK, width=4)
    # ঢাকনা (খুলে পেছনে হেলে আছে)
    if lid > 0.02:
        lh = int(40 + 190 * lid)
        d.polygon([(x0, y0 - 4), (x1, y0 - 4), (x1 - 26, y0 - 4 - lh), (x0 + 26, y0 - 4 - lh)],
                  fill=(58, 44, 32), outline=INK, width=7)
        d.polygon([(x0 + 22, y0 - 16), (x1 - 22, y0 - 16), (x1 - 40, y0 - lh + 4),
                   (x0 + 40, y0 - lh + 4)], fill=(30, 26, 30), outline=INK, width=4)
        d.line([(x0 + 60, y0 - lh + 30), (x1 - 70, y0 - lh + 30)], fill=(86, 74, 52), width=6)
        B.draw(lay, (cx, y0 - lh + 46), "১০ কোটি", 30, (196, 160, 92), weight=800, anchor="ma")
    # ভেতরের আস্তরণ
    d.rectangle([x0 + 22, y0 + 34, x1 - 22, y1 - 34], fill=(18, 18, 22))
    for j in range(4):
        d.line([(x0 + 22, y0 + 62 + j * 40), (x1 - 22, y0 + 62 + j * 40)],
               fill=(30, 30, 38), width=3)
    # আয়না
    mx, my, mw, mh = x0 + 56, y0 + 58, 132, 122
    d.rounded_rectangle([mx, my, mx + mw, my + mh], radius=12, fill=(120, 148, 164),
                        outline=(206, 228, 240), width=5)
    d.rounded_rectangle([mx + 10, my + 10, mx + mw - 10, my + mh - 10], radius=8,
                        fill=(186, 212, 228))
    d.line([(mx + 22, my + mh - 18), (mx + mw - 22, my + 22)], fill=(248, 254, 255), width=14)
    d.line([(mx + 34, my + mh - 14), (mx + mw - 18, my + 40)], fill=(214, 238, 248), width=5)
    # স্যাটেলাইট ফোন
    fx, fy, fw, fh = x0 + 232, y0 + 52, 132, 140
    d.rounded_rectangle([fx, fy, fx + fw, fy + fh], radius=16, fill=(40, 42, 50),
                        outline=INK, width=6)
    d.rounded_rectangle([fx + 12, fy + 14, fx + fw - 12, fy + 70], radius=6, fill=(18, 48, 42),
                        outline=(90, 224, 184), width=4)
    for r2 in range(3):
        for c2 in range(3):
            d.ellipse([fx + 16 + c2 * 34, fy + 84 + r2 * 18, fx + 34 + c2 * 34, fy + 100 + r2 * 18],
                      fill=(70, 74, 88))
    d.line([(fx + fw - 6, fy + 26), (fx + fw + 52, fy - 54)], fill=(110, 114, 130), width=10)
    d.ellipse([fx + fw + 42, fy - 68, fx + fw + 62, fy - 48], fill=(150, 255, 220))
    im.alpha_composite(lay)
    if k > 0.02:
        im = K._glow_add(im.convert("RGB"), cx, cy - 120, 520, (120, 220, 245), 0.17 * k).convert("RGBA")
    return im


def phone_rings(im, t, x, y, k=1.0):
    a = clamp(k)
    if a <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(3):
        ph = (t * 2.2 + i * 0.33) % 1.0
        rr = 40 + ph * 190
        d.arc([x - rr, y - rr * 0.75, x + rr, y + rr * 0.75], 200, 340,
              fill=(150, 255, 220, int(220 * a * (1 - ph))), width=5)
        d.arc([x - rr, y - rr * 0.75, x + rr, y + rr * 0.75], 20, 160,
              fill=(150, 255, 220, int(220 * a * (1 - ph))), width=5)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, y, 260, (140, 255, 220), 0.35 * a).convert("RGBA")
    return im


# ---------------------------------------------------------------- শট ১: হুক
def shot_hack(t):
    im = P2.pit_room(t, 0.9)
    im = P2.pit_walls(im)
    im = P2.acid_pit(im, t, 1846, 0.55, 0.45, 120, W - 120)
    im = P2.catwalk(im, 1726)
    im = detbox(im, 540, 1540, t, 1.0)
    im = wire(im, 360, 220, 1470, 0.0, 0.5, 56, 1.0, t=t)
    im = wire(im, 720, 220, 1470, 0.0, 0.5, 56, 1.0, t=t)
    im = K.actor(im, FAR, x=236, ground=1726, scale=0.78,
                 tint=(255, 214, 200), tint_k=0.20, hit_at=(540, 900), cool=(74, 88, 118),
                 eyes=1.0 * K.blink(t, 0.3, 0.9), brow=-0.9, mouth=0.45, mshape="AA",
                 tilt=0.05, turn=0.22, head_drop=-8,
                 breath=2.4 + 0.9 * math.sin(t * 9.0), sweat=1.0, sweat_ph=t * 3.4,
                 sway=1.8 * math.sin(t * 2.2),
                 arm_l=(30, 66), arm_r=(-52, 30), fist_l=0.8, fist_r=1.0, shadow=0.42,
                 shadow_w=250)
    im = P.hud_timer(im, tval(t), t, cx=540, cy=214, s=0.92, hot=1.0, label="DETONATION IN")
    im = P2.chip(im, "TWO GLASS WIRES — NO COLOUR", 540, 372, (150, 230, 255), 0.86, 1.0,
                 0.35 + 0.3 * math.sin(t * 5.0))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    al = int(46 + 26 * math.sin(t * 4.0))
    d.rectangle([0, 0, 26, H], fill=(255, 40, 30, al))
    d.rectangle([W - 26, 0, W, H], fill=(255, 40, 30, al))
    im.alpha_composite(lay)
    dx, dy = P.shake(t, 3.0, seed=1.1)
    return P.cam(im, 1.16 + 0.06 * clamp(t / 7.0), 540 + dx, 960 + dy)


# ---------------------------------------------------------------- শট ২: ডিডাকশন
def shot_bend(t):
    tt = t - S0["bend"]
    im = P2.pit_room(t, 0.8)
    im = P2.pit_walls(im)
    im = P2.acid_pit(im, t, 1846, 0.45, 0.4, 120, W - 120)
    bend_l = 92 * math.exp(-((tt - 2.4) / 0.55) ** 2)
    bend_r = 74 * math.exp(-((tt - 7.4) / 0.6) ** 2) + 74 * math.exp(-((tt - 10.6) / 0.7) ** 2)
    leak = clamp((tt - 7.0) / 0.5) * (1 - clamp((tt - 11.4) / 0.6))
    im = wire(im, 360, 220, 1470, -bend_l, 0.42, 54, 1.0, t=t)
    im = wire(im, 720, 220, 1470, bend_r, 0.42, 54, 1.0, t=t,
              red=clamp((tt - 7.3) / 0.4), redpos=0.42 + 0.30 * clamp((tt - 8.0) / 2.4))
    if leak > 0.05:
        ex, ey = 720 + bend_r, 220 + (1470 - 220) * 0.42
        im = K._glow_add(im.convert("RGB"), ex, ey, 240, (255, 70, 50), 0.55 * leak).convert("RGBA")
    if 1.6 < tt < 4.0:
        im = fingers(im, 360 - bend_l, 220 + (1470 - 220) * 0.42, 1.0, 1,
                     clamp((tt - 1.6) / 0.4) * (1 - clamp((tt - 3.5) / 0.5)))
    if 6.6 < tt:
        im = fingers(im, 720 + bend_r, 220 + (1470 - 220) * 0.42, 1.0, -1,
                     clamp((tt - 6.6) / 0.4))
    im = P.hud_timer(im, tval(t), t, cx=262, cy=214, s=0.62, hot=1.0, label="DETONATION IN")
    if tt > 7.4:
        im = P2.chip(im, "MICRO-BEND — LIGHT LEAK", 540, 300, (255, 96, 80), 0.80,
                     clamp((tt - 7.4) / 0.4), 0.4)
    if tt > 9.4:
        im = P2.chip(im, "SIGNAL FOUND : WIRE B", 540, 388, (255, 214, 120), 0.80,
                     clamp((tt - 9.4) / 0.4), 0.2)
    dx, dy = P.shake(t, 2.0 + 2.0 * leak, seed=2.2)
    return P.cam(im, 1.22 + 0.08 * clamp(tt / 11.0), 540 + dx, 900 + dy)


# ---------------------------------------------------------------- শট ৩: ডিসআর্ম
def shot_smash(t):
    tt = t - S0["smash"]
    imp = clamp((tt - (CRACK - S0["smash"])) / 0.10)
    im = P2.pit_room(t, 0.8)
    im = P2.pit_walls(im)
    im = P2.acid_pit(im, t, 1846, 0.45, 0.4, 120, W - 120)
    im = wire(im, 360, 220, 1470, 0.0, 0.42, 54, 1.0, t=t)
    im = wire(im, 720, 220, 1470, 0.0, 0.42, 54, 1.0, t=t, red=(1 - imp) * 0.9, redpos=0.42,
              broken=clamp((tt - 0.22) / 0.12))
    im = detbox(im, 540, 1540, t, 1.0)
    # বুটের হিল (ডান দিক থেকে এসে আঘাত)
    if tt < 1.9:
        by = 220 + (1470 - 220) * 0.42 - 10
        xoff = 320 * max(1 - clamp(tt / 0.24), clamp((tt - 0.30) / 0.34))
        bx = 720 + xoff
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.polygon([(bx + 96, by - 60), (bx + 214, by - 74), (bx + 236, by - 392),
                   (bx + 130, by - 376)], fill=(38, 30, 28), outline=INK, width=8)
        d.polygon([(bx - 26, by - 44), (bx + 130, by - 58), (bx + 150, by + 30),
                   (bx - 14, by + 44)], fill=(30, 24, 22), outline=INK, width=8)
        d.rounded_rectangle([bx - 30, by + 28, bx + 156, by + 70], radius=14,
                            fill=(22, 20, 24), outline=INK, width=6)
        for j in range(6):
            d.line([(bx - 16 + j * 30, by + 40), (bx - 6 + j * 30, by + 60)],
                   fill=(64, 60, 66), width=5)
        d.rounded_rectangle([bx + 100, by - 130, bx + 226, by - 74], radius=10,
                            fill=(58, 46, 40), outline=INK, width=5)
        for j in range(3):
            d.line([(bx + 106, by - 118 + j * 18), (bx + 220, by - 118 + j * 18)],
                   fill=(96, 78, 62), width=4)
        for j in range(4):
            d.line([(bx + 250 + j * 26, by - 300), (bx + 200 + j * 26, by - 250)],
                   fill=(200, 220, 240, 60), width=6)
        im.alpha_composite(lay)
    if tt > 0.20:
        im = shards(im, t, clamp((tt - 0.20) / 1.2), 720, 220 + (1470 - 220) * 0.42)
        im = P2.smoke(im, t, clamp((tt - 0.35) / 0.8), 720, 700)
    if tt > 0.24:
        a = clamp((tt - 0.24) / 0.25)
        lay = Image.new("RGBA", im.size, (255, 255, 255, int(170 * a * (1 - clamp((tt - 0.42) / 0.22)))))
        im = Image.alpha_composite(im.convert("RGBA"), lay)
    im = P.hud_timer(im, 0, t, cx=540, cy=214, s=0.86, hot=0.6, label="DETONATION IN")
    if tt > 0.40:
        im = P2.chip(im, "CRACK — PULSE DEAD", 540, 392, (150, 255, 220), 0.86,
                     clamp((tt - 0.40) / 0.3), 0.2)
    dx, dy = P.shake(t, 2.0 + 14.0 * (1 - clamp((tt - 0.5) / 1.2)), seed=3.3)
    return P.cam(im, 1.16 + 0.06 * clamp(tt / 4.0), 540 + dx, 880 + dy)


# ---------------------------------------------------------------- শট ৪: কেস
def shot_case(t):
    tt = t - S0["case"]
    im = P2.pit_room(t, 0.55)
    im = P2.pit_walls(im)
    im = P2.acid_pit(im, t, 1846, 0.4, 0.4, 120, W - 120)
    im = P2.catwalk(im, 1726)
    lid = clamp((tt - 0.70) / 0.55)
    im = case_open(im, t, 620, 1482, lid, lid)
    if tt > RING - S0["case"]:
        im = phone_rings(im, t, 620 + 78, 1430, clamp((tt - (RING - S0["case"])) / 0.3))
    im = K.actor(im, FAR, x=178, ground=1726, scale=0.74,
                 tint=(200, 240, 255), tint_k=0.26, hit_at=(540, 900), cool=(70, 100, 130),
                 eyes=1.0 * K.blink(t, 0.4, 1.1), brow=-0.2, mouth=0.30, mshape="OO",
                 tilt=0.10, turn=0.30, head_drop=4,
                 breath=1.7, sweat=0.8, sweat_ph=t * 2.2,
                 sway=1.2 * math.sin(t * 1.7),
                 arm_l=(24, 40), arm_r=(-24, 40), fist_l=0.4, fist_r=0.4, shadow=0.4,
                 shadow_w=250)
    if tt > 0.75:
        im = P2.chip(im, "NO MONEY — JUST A MIRROR", 540, 700, (150, 230, 255), 0.84,
                     clamp((tt - 0.75) / 0.4), 0.25)
    dx, dy = P.shake(t, 2.0, seed=4.4)
    return P.cam(im, 1.20 + 0.06 * clamp(tt / 8.0), 560 + dx, 1080 + dy)


# ---------------------------------------------------------------- শট ৫: আয়না
def face_reflection(im, cx, cy, rad, t):
    """আয়নায় ফারহানের উল্টো (মিরর) মুখ।"""
    tmp = Image.new("RGBA", (W, H), (16, 18, 24, 255))
    tmp = K.actor(tmp, FAR, x=540, ground=1560, scale=1.05,
                  tint=(255, 236, 230), tint_k=0.22, hit_at=(540, 900), cool=(80, 90, 120),
                  eyes=1.0, brow=0.3, mouth=0.22, mshape="OO",
                  tilt=0.05, turn=0.12, head_drop=2, breath=1.4, sweat=0.6, sweat_ph=2.0,
                  sway=0.0, arm_l=(10, 10), arm_r=(-10, 10), fist_l=0.2, fist_r=0.2, shadow=0.0)
    box = (540 - 230, 700, 540 + 230, 1150)
    face = tmp.crop(box).transpose(Image.FLIP_LEFT_RIGHT)
    face = Image.new("RGBA", face.size, (206, 228, 240, 255)).convert("RGBA") if False else face
    # আয়নার কাঁচের আভা
    gl = Image.new("RGBA", face.size, (200, 226, 244, 46))
    face = Image.alpha_composite(face.convert("RGBA"), gl)
    # রক্তের দাগ
    d = ImageDraw.Draw(face)
    for (x, y, w2, h2) in ((150, 250, 60, 16), (196, 300, 40, 12), (128, 210, 34, 10)):
        d.line([(x, y), (x + w2, y + h2)], fill=(170, 30, 34, 220), width=7)
    mask = Image.new("L", face.size, 0)
    ImageDraw.Draw(mask).ellipse([0, 0, face.size[0], face.size[1]], fill=255)
    face.putalpha(mask)
    sc = (2 * rad) / face.size[0]
    face = face.resize((int(face.size[0] * sc), int(face.size[1] * sc)), Image.LANCZOS)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    lay.alpha_composite(face, (int(cx - face.size[0] / 2), int(cy - face.size[1] / 2)))
    im = im.convert("RGBA")
    im.alpha_composite(lay)
    return im


def shot_mirror(t):
    tt = t - S0["mirror"]
    im = P2.pit_room(t, 0.45)
    im = P2.pit_walls(im)
    im = P2.acid_pit(im, t, 1846, 0.30, 0.3, 120, W - 120)
    cx, cy, rad = 486, 900, 312
    # আয়নার ফ্রেম
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([cx - rad - 26, cy - rad - 26, cx + rad + 26, cy + rad + 26],
              fill=(30, 30, 38, 255), outline=INK, width=8)
    d.ellipse([cx - rad - 14, cy - rad - 14, cx + rad + 14, cy + rad + 14],
              fill=(190, 214, 228, 255))
    im.alpha_composite(lay)
    im = face_reflection(im, cx, cy, rad, t)
    d2 = ImageDraw.Draw(im)
    d2.line([(cx - rad * 0.68, cy + rad * 0.56), (cx + rad * 0.26, cy - rad * 0.70)],
            fill=(255, 255, 255, 58), width=14)
    # ফোন
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([cx + 250, 1336, cx + 360, 1612], radius=22, fill=(38, 40, 48),
                        outline=INK, width=7)
    d.rounded_rectangle([cx + 264, 1352, cx + 346, 1440], radius=8, fill=(20, 46, 40),
                        outline=(90, 220, 180), width=4)
    for r2 in range(3):
        for c2 in range(3):
            d.ellipse([cx + 272 + c2 * 24, 1468 + r2 * 26, cx + 288 + c2 * 24, 1484 + r2 * 26],
                      fill=(72, 76, 90))
    d.line([(cx + 344, 1368), (cx + 392, 1284)], fill=(96, 100, 116), width=10)
    d.ellipse([cx + 384, 1272, cx + 402, 1290], fill=(150, 255, 220))
    im.alpha_composite(lay)
    im = phone_rings(im, t, cx + 306, 1468, 1.0 - clamp((tt - 3.0) / 1.0))
    if t > CARD:
        a = clamp((t - CARD) / 0.4)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rectangle([0, 1180, W, 1400], fill=(6, 8, 12, int(226 * a)))
        d.line([(0, 1180), (W, 1180)], fill=(150, 255, 220, int(220 * a)), width=4)
        d.line([(0, 1400), (W, 1400)], fill=(150, 255, 220, int(220 * a)), width=4)
        im.alpha_composite(lay)
        K.enl(im, 210, 1206, "TEST COMPLETED", 62, (150, 255, 220), 6, alpha=int(235 * a))
        K.enl(im, 210, 1300, "STATUS : RECRUITED", 44, (255, 214, 120), 3, alpha=int(225 * a))
    dx, dy = P.shake(t, 2.0, seed=5.1)
    return P.cam(im, 1.04 + 0.05 * clamp(tt / 10.0), 540 + dx, 990 + dy)


def shot_loop(t):
    p = (t - S0["loop"]) / (DUR - S0["loop"])
    if p < 0.05:
        return Image.new("RGBA", (W, H), (250, 250, 252, 255))
    q = min(p, 0.93)
    u = 0.0 if q >= 0.928 else 2.2 * (1 - q)
    im = shot_hack(u)
    if p < 0.35:
        lay = Image.new("RGBA", im.size, (255, 255, 255, int(160 * (1 - p / 0.35))))
        im = Image.alpha_composite(im.convert("RGBA"), lay)
    return im


SHOT_FN = {"hack": shot_hack, "bend": shot_bend, "smash": shot_smash,
           "case": shot_case, "mirror": shot_mirror, "loop": shot_loop}


# ---------------------------------------------------------------- ক্যাপশন
CAPS = [
    (0.10, S0["bend"] - 0.10, "৭ সেকেন্ড — দুটোই স্বচ্ছ কাঁচের তার", ["৭"]),
    (S0["bend"], S0["smash"], "মাইক্রো-বেণ্ডিং — ডান তারে লাল লিক", ["মাইক্রো-বেণ্ডিং"]),
    (S0["smash"], S0["case"], "বুটের হিলে চূর্ণ — টাইমার ০০:০০", ["০০:০০"]),
    (S0["case"], S0["mirror"], "কেস খুলল — টাকা নেই, শুধু আয়না আর ফোন", ["টাকা"]),
    (S0["mirror"], CARD - 0.2, "“ওয়েলকাম টু দ্য শ্যাডোস, এজেন্ট ফারহান!”", ["ওয়েলকাম"]),
    (CARD - 0.1, DUR - 2.30, "কমেন্টে জানান — কোন পর্ব সেরা লেগেছে?", ["কমেন্টে"]),
]


def draw_caps(im, t):
    for (a, b, txt, yk) in CAPS:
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
                    B.draw(lay, (xx, y), wd, size, col, weight=800, anchor="la")
                    xx += B.width(wd, size) + gap
            im.alpha_composite(lay)
    return im


def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.46).convert("RGBA")
    return draw_caps(im, t).convert("RGB")


# ---------------------------------------------------------------- অডিও
def _band(sig, lo, hi):
    sp = np.fft.rfft(sig)
    f = np.fft.rfftfreq(len(sig), 1 / SR)
    m = ((f > lo) & (f < hi)).astype(np.float32)
    m = np.convolve(m, np.ones(9) / 9, mode="same")
    return np.fft.irfft(sp * m, len(sig)).astype(np.float32)


def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(77)
    mix = (0.070 * np.sin(2 * np.pi * 44 * t) + 0.042 * np.sin(2 * np.pi * 66 * t)
           + np.convolve(rng.standard_normal(n), np.ones(1400) / 1400, mode="same") * 0.08)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j >= n:
            return
        if j < 0:
            sig, j = sig[-j:], 0
        m = min(len(sig), n - j)
        if m > 0:
            mix[j:j + m] += sig[:m] * gain

    def sweep(f0, f1, dur, amp=0.2, env=1.0, curve=1.6):
        l = int(dur * SR)
        x = np.arange(l) / SR
        f = f0 * (f1 / f0) ** (x / dur)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * (x / dur) ** curve * amp
        return s

    # ১) টেনশন রাইজার + হৃৎস্পন্দন
    add(sweep(90, 1500, 7.0, 0.16, curve=2.0), 0.0)
    bt, rate = 0.4, 0.86
    while bt < S0["smash"] - 0.3:
        for off, g in ((0.0, 1.0), (0.16, 0.62)):
            l = int(0.17 * SR)
            x = np.arange(l) / SR
            add(np.sin(2 * np.pi * 54 * x) * np.exp(-x * 24) * 0.40 * g, bt + off)
        rate = max(0.33, rate - 0.008)
        bt += rate
    # ২) টাইমার টিক
    bt = 0.3
    while bt < S0["smash"]:
        l = int(0.06 * SR)
        x = np.arange(l) / SR
        add(np.sin(2 * np.pi * 2100 * x) * np.exp(-x * 55) * 0.14, bt)
        bt += 0.5
    # ৩) কাঁচ বাঁকানোর ক্রিক
    for at in (S0["bend"] + 2.2, S0["bend"] + 6.6, S0["bend"] + 9.6):
        l = int(0.7 * SR)
        x = np.arange(l) / SR
        cr = np.convolve(rng.standard_normal(l), np.ones(26) / 26, mode="same") * 0.30
        cr += np.sin(2 * np.pi * (1400 + 500 * np.sin(2 * np.pi * 7 * x)) * x) * 0.06
        add(cr * np.exp(-x * 3.4), at)
    # ৪) লেজার হুইন + পালস
    l = int(5.6 * SR)
    x = np.arange(l) / SR
    lz = np.sin(2 * np.pi * (620 + 900 * (x / 5.6)) * x) * 0.10
    lz *= (0.45 + 0.55 * (np.sin(2 * np.pi * 6.0 * x) > 0))
    add(lz * np.clip(x / 0.8, 0, 1), S0["bend"] + 6.2)
    # ৫) CRACK
    l = int(1.3 * SR)
    x = np.arange(l) / SR
    crk = np.convolve(rng.standard_normal(l), np.ones(6) / 6, mode="same") * 0.9
    crk *= np.exp(-x * 7)
    crk += np.sin(2 * np.pi * (2600 - 1600 * x) * x) * np.exp(-x * 12) * 0.4
    crk += np.sin(2 * np.pi * (90 - 40 * x) * x) * np.exp(-x * 5) * 0.5
    add(crk, CRACK)
    # ৬) BEEP-CLICK (ডিসআর্ম)
    l = int(0.5 * SR)
    x = np.arange(l) / SR
    add(np.sin(2 * np.pi * 1320 * x) * np.exp(-x * 30) * 0.22, ZERO)
    add(np.convolve(rng.standard_normal(int(0.09 * SR)), np.ones(4) / 4, mode="same") * 0.35, ZERO + 0.14)
    # ৭) কেসের লক খোলা
    l = int(0.4 * SR)
    x = np.arange(l) / SR
    add(np.convolve(rng.standard_normal(l), np.ones(5) / 5, mode="same") * np.exp(-x * 30) * 0.5, OPEN)
    add(np.sin(2 * np.pi * 260 * x) * np.exp(-x * 18) * 0.22, OPEN + 0.06)
    # ৮) ভিন্টেজ ফোন রিং
    def ring(at):
        for r in range(2):
            st = at + r * 0.55
            lr = int(0.40 * SR)
            xr = np.arange(lr) / SR
            bell = (np.sin(2 * np.pi * 1040 * xr) + 0.7 * np.sin(2 * np.pi * 1560 * xr)
                    + 0.4 * np.sin(2 * np.pi * 2080 * xr))
            bell *= (0.6 + 0.4 * np.sin(2 * np.pi * 18 * xr)) * np.exp(-xr * 1.4) * 0.16
            add(bell, st)
    ring(RING)
    ring(RING + 1.35)
    ring(RING + 2.70)
    # ৯) ড্রপ মিউজিক (টুইস্ট)
    l = int(9.0 * SR)
    x = np.arange(l) / SR
    dr = (np.sin(2 * np.pi * (120 - 66 * x) * x) * np.exp(-x * 0.55) * 0.42
          + np.sin(2 * np.pi * 196 * x) * np.exp(-x * 1.1) * 0.10)
    add(dr, S0["mirror"] - 0.2)
    add(np.convolve(rng.standard_normal(int(1.6 * SR)), np.ones(300) / 300, mode="same") * 0.10,
        S0["mirror"])
    # ১০) লুপে ঢোকার রাইজার
    add(sweep(110, 1700, 1.9, 0.20, curve=2.4), S0["loop"] - 1.9)
    # VO ডাকিং
    duck = np.ones(n, np.float32)
    for c in ORDER:
        a0, a1 = VO[c] - 0.14, VEND[c] + 0.18
        duck -= 0.55 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.42, 1.0)
    for c in ORDER:
        a = AUD[c]
        if c == "q4":                       # স্পিকার/ফোনের কণ্ঠ
            a = np.tanh(_band(a, 380, 3100) * 2.4).astype(np.float32) * 0.85
        wet = np.convolve(a, np.ones(1500) / 1500, mode="same") * 0.4
        sig = (a + wet * 0.13).astype(np.float32)
        j = int((VO[c] - SPAN[c][0]) * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            continue
        m = max(0, min(len(sig), n - j))
        if m:
            mix[j:j + m] += sig[:m] * 2.45
    if "q4" in VO:                          # ফোনে কণ্ঠ শুরুর ক্লিক
        l = int(0.14 * SR)
        x = np.arange(l) / SR
        add(np.convolve(rng.standard_normal(l), np.ones(6) / 6, mode="same") * np.exp(-x * 26) * 0.35,
            VO["q4"] - 0.10)
    mix = np.tanh(mix * 1.12)
    mix[0:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
    mix[-int(0.28 * SR):] *= np.linspace(1, 0, int(0.28 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "pf3-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_pf3.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", raw], stdin=subprocess.PIPE)
    tot = NFR if secs is None else int(secs * FPS)
    for i in range(tot):
        pr.stdin.write(frame(i / FPS).tobytes())
        if i % 120 == 0:
            print(" ", i, "/", tot, flush=True)
    pr.stdin.close()
    pr.wait()
    cmd = [ff(), "-y", "-v", "error", "-i", raw]
    if audio:
        cmd += ["-i", audio, "-c:a", "aac", "-b:a", "192k", "-ac", "1", "-ar", str(SR)]
    cmd += ["-c:v", "copy", "-shortest", "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True)
    os.remove(raw)
    print("done rc", pr.returncode, "%.2f MB" % (os.path.getsize(out) / 1e6))


def render():
    _encode(os.path.join(BUILD, "glass-story.mp4"), None, build_audio())


def preview(sec=16.0):
    mix = build_audio()
    wv = os.path.join(BUILD, "_pf3_prev.wav")
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "glass-preview.mp4"), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/pf3q", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/pf3q/f%02d.png" % i)
    print("qa ok")


def thumb():
    im = shot_bend(S0["bend"] + 8.4).convert("RGBA")
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(10):
        d.rectangle([0, 1180 + i * 26, W, 1206 + i * 26], fill=(6, 5, 9, 26 + 26 * i))
    d.rectangle([0, 1440, W, H], fill=(7, 6, 10, 246))
    im = Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(5)))
    B.draw(im, (W // 2, 1462), "কাঁচের তারের গোপন রহস্য!", 68, (255, 214, 96), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1570), "বেঁচে ফিরল ফারহান?", 62, (255, 250, 246), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1672), "উত্তর কমেন্টে — Part 3", 40, (150, 255, 220), weight=700, anchor="ma")
    im.convert("RGB").save(os.path.join(BUILD, "glass-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO:", {k: (round(v, 2), round(VEND[k], 2)) for k, v in VO.items()}, "end", round(_prev, 2))
    {"qa": qa, "thumb": thumb, "preview": preview}.get(cmd, render)()
