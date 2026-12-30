"""dd2_film.py — "DOOMSDAY: GROUND ZERO" · ৬০.০ s · 1080×1920 · 24 fps

    python3 dd2_film.py            # ফুল রেন্ডার → build/doomsday-ground-zero.mp4
    python3 dd2_film.py qa         # কিছু ফ্রেম PNG → /tmp/dd2qa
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
import dd2
from dd2 import bg_alley, bg_mist
from dd_film import BUILD, cam, clamp, dust, fade, ff, vignette

W, H = 1080, 1920
FPS, SR = 24, 48_000
DUR = 60.0
NFR = int(DUR * FPS)
INK = (22, 18, 24)
GOLD = (255, 206, 64)
GREEN = (150, 255, 176)
CYAN = (96, 206, 255)
BLOOD = (150, 34, 34)
WAV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "doomsday", "w")
EN_FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


# ------------------------------------------------------------------ অডিও/টাইমলাইন
def load(p):
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        return a


def segs(a, thr=0.012, gap=0.055):
    """কথার সিলেবল-ব্লক (নীরবতা দিয়ে ভাগ)।"""
    on = np.abs(a) > thr
    out, i, n = [], 0, len(a)
    while i < n:
        if on[i]:
            j = i
            last = i
            while j < n and (on[j] or (j - last) < gap * SR):
                if on[j]:
                    last = j
                j += 1
            a0, b0 = i / SR, (last + 1) / SR
            if b0 - a0 > 0.04:
                out.append((a0, b0))
            i = j
        else:
            i += 1
    return out


VO = [("n1", 0.80), ("n2", 7.80), ("n3", 14.40), ("n4", 24.00), ("n5", 39.50), ("n6", 46.50)]
AUD = {cid: load(os.path.join(WAV, cid + ".wav")) for cid, _ in VO}
SEG = {cid: segs(a) for cid, a in AUD.items()}
END = {cid: (SEG[cid][-1][1] if SEG[cid] else 0.0) for cid in AUD}

SHOTS = [(0.00, "fort"), (7.00, "float"), (14.20, "fallen"), (21.00, "mist"),
         (31.40, "close"), (38.00, "blast"), (44.80, "title"), (52.00, "tag")]
ENDT = DUR


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-6:
            cur = s
    i = SHOTS.index(cur)
    nxt = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else DUR
    return cur[1], cur[0], nxt


# ------------------------------------------------------------------ প্লেট
_PL = {}


def plate(fn):
    k = fn.__name__
    if k not in _PL:
        _PL[k] = fn().convert("RGB")
    return _PL[k].copy().convert("RGBA")


def grad(top, bot, h=H):
    a = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    col = (np.array(top, np.float32)[None, :] * (1 - a) + np.array(bot, np.float32)[None, :] * a)
    arr = np.repeat(col[:, None, :], W, axis=1).astype(np.uint8)
    return Image.fromarray(arr, "RGB")


def stars(d, n=170, seed=5, col=(200, 208, 230), y0=0, y1=1200):
    rng = np.random.default_rng(seed)
    for _ in range(n):
        x, y = rng.uniform(0, W), rng.uniform(y0, y1)
        r = rng.uniform(0.8, 2.6)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)


def onion(d, cx, base, r, h, fill, ow=8, sky=None):
    """পেঁয়াজ-আকৃতির গম্বুজ + চূড়া।"""
    pts = []
    for k in range(31):
        a = math.pi * k / 30
        px = cx - math.cos(a) * r
        py = base - math.sin(a) * h
        if k in (0, 30):
            py = base
        pts.append((px, py))
    d.polygon(pts, fill=fill, outline=INK, width=ow)
    d.polygon([(cx - r * 0.13, base - h * 0.93), (cx, base - h - r * 0.52),
               (cx + r * 0.13, base - h * 0.93)], fill=fill, outline=INK, width=ow)
    d.ellipse([cx - 11, base - h - r * 0.66, cx + 11, base - h - r * 0.42], fill=fill, outline=INK, width=5)


def bg_fort():
    im = grad((10, 8, 20), (52, 26, 30))
    d = ImageDraw.Draw(im)
    stars(d, 190, seed=11, y1=1100)
    # রক্তাভ চাঁদ
    d.ellipse([690, 180, 930, 420], fill=(122, 44, 46), outline=(60, 20, 24), width=8)
    d.ellipse([724, 214, 896, 386], fill=(156, 62, 58))
    # দুর্গের দেয়াল
    d.rectangle([0, 1180, W, H], fill=(104, 50, 42), outline=INK, width=10)
    for y in range(1210, H, 46):
        d.line([(0, y), (W, y)], fill=(84, 38, 32), width=4)
    for x in range(0, W, 92):
        d.rectangle([x, 1180, x + 44, 1228], fill=(104, 50, 42), outline=INK, width=6)
    # গম্বুজ
    onion(d, 540, 1180, 210, 330, (140, 68, 56))
    onion(d, 232, 1180, 126, 196, (124, 60, 50))
    onion(d, 848, 1180, 126, 196, (124, 60, 50))
    # খিলান
    for cx in (232, 540, 848):
        d.pieslice([cx - 62, 1330, cx + 62, 1470], 180, 360, fill=(30, 22, 26), outline=INK, width=8)
        d.rectangle([cx - 62, 1400, cx + 62, 1470], fill=(30, 22, 26), outline=INK, width=8)
    # মেঝে + কুয়াশা
    d.rectangle([0, 1700, W, H], fill=(38, 32, 34), outline=INK, width=8)
    fog = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(fog).ellipse([-240, 1480, W + 240, 1980], fill=(58, 44, 52))
    im = Image.blend(im, fog.filter(ImageFilter.GaussianBlur(80)), 0.42)
    return im


def bg_float():
    im = grad((22, 12, 30), (78, 32, 58))
    d = ImageDraw.Draw(im)
    stars(d, 120, seed=8, col=(190, 176, 230), y1=900)
    rng = np.random.default_rng(31)
    # উল্টো শহর: ছাদ নিচে, ভিত দেয়ালে
    x = -40
    while x < W + 60:
        bw = int(rng.integers(90, 190))
        bh = int(rng.integers(380, 980))
        d.rectangle([x, -20, x + bw, bh], fill=(34, 26, 44), outline=INK, width=7)
        for wy in range(40, bh - 60, 76):
            for wx in range(x + 16, x + bw - 26, 50):
                if rng.random() > 0.42:
                    d.rectangle([wx, wy, wx + 22, wy + 30], fill=(196, 168, 96))
        # উল্টো ছাদ/অ্যান্টেনা নিচের দিকে
        d.polygon([(x - 8, bh), (x + bw + 8, bh), (x + bw * 0.5, bh + 54)],
                  fill=(34, 26, 44), outline=INK, width=6)
        d.line([(x + bw * 0.5, bh + 40), (x + bw * 0.5, bh + 120)], fill=INK, width=6)
        x += bw + int(rng.integers(6, 34))
    # ভাসমান পাথর
    for _ in range(12):
        px, py = rng.uniform(0, W), rng.uniform(760, 1150)
        s2 = rng.uniform(30, 80)
        d.polygon([(px, py), (px + s2, py + s2 * 0.4), (px + s2 * 0.5, py + s2)],
                  fill=(30, 24, 38), outline=INK, width=6)
    # বুড়িগঙ্গা
    d.rectangle([0, 1210, W, H], fill=(10, 26, 40), outline=INK, width=10)
    for i in range(26):
        y = 1240 + i * 28
        d.line([(0, y), (W, y)], fill=(14 + i, 34 + i, 52 + i), width=5)
    return im


def bg_skyline():
    im = grad((12, 10, 20), (46, 26, 30))
    d = ImageDraw.Draw(im)
    stars(d, 150, seed=17, y1=800)
    rng = np.random.default_rng(23)
    y0 = 1180
    # দূরের স্কাইলাইন
    x = -30
    while x < W + 40:
        bw = int(rng.integers(60, 150))
        bh = int(rng.integers(150, 560))
        d.rectangle([x, y0 - bh, x + bw, y0 + 120], fill=(26, 22, 32), outline=INK, width=6)
        for wy in range(y0 - bh + 26, y0 + 60, 54):
            for wx in range(x + 14, x + bw - 20, 40):
                if rng.random() > 0.55:
                    d.rectangle([wx, wy, wx + 16, wy + 20], fill=(214, 156, 80))
        x += bw + int(rng.integers(4, 26))
    # মিনার + টাওয়ার
    for (mx, mh) in ((190, 210), (250, 150), (880, 240)):
        d.rectangle([mx, y0 - mh, mx + 46, y0 + 120], fill=(28, 24, 34), outline=INK, width=6)
        onion(d, mx + 23, y0 - mh, 40, 54, (28, 24, 34), ow=6)
    d.rectangle([520, 520, 596, y0 + 120], fill=(24, 20, 30), outline=INK, width=6)
    d.polygon([(500, 520), (616, 520), (558, 430)], fill=(24, 20, 30), outline=INK, width=6)
    # রাস্তা/মেঝে
    d.rectangle([0, 1300, W, H], fill=(30, 26, 28), outline=INK, width=8)
    for i in range(6):
        d.line([(0, 1330 + i * 110), (W, 1330 + i * 110)], fill=(36, 32, 34), width=5)
    return im


def bg_cosmos():
    im = Image.new("RGB", (W, H), (8, 8, 14))
    neb = Image.new("RGB", (W, H), (0, 0, 0))
    nd = ImageDraw.Draw(neb)
    rng = np.random.default_rng(41)
    for i in range(9):
        cx, cy = rng.uniform(0, W), rng.uniform(200, 1500)
        r = rng.uniform(180, 460)
        col = [(70, 20, 26), (22, 60, 46), (36, 26, 62)][i % 3]
        nd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    im = Image.blend(im, neb.filter(ImageFilter.GaussianBlur(150)), 0.85)
    d = ImageDraw.Draw(im)
    stars(d, 320, seed=43, col=(230, 232, 255), y0=0, y1=H)
    return im


# ------------------------------------------------------------------ শট
def crack_glow(im, pr, t):
    """গম্বুজের ফাটল: রক্তবর্ণ আলো।"""
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rng = np.random.default_rng(77)
    pts = [(540, 1180)]
    x, y = 540, 1180
    for i in range(9):
        x += rng.uniform(-64, 64)
        y -= rng.uniform(30, 78)
        pts.append((x, y))
    cut = max(2, int(len(pts) * (0.35 + 0.65 * pr)))
    seg = pts[:cut]
    wid = int(4 + 16 * pr)
    d.line(seg, fill=BLOOD + (int(150 + 105 * pr),), width=wid, joint="curve")
    d.line(seg, fill=(255, 120, 90, int(90 * pr)), width=max(2, wid // 3), joint="curve")
    glow = lay.filter(ImageFilter.GaussianBlur(26))
    im.alpha_composite(glow)
    im.alpha_composite(lay)
    # গলিত আলোর ফোঁটা
    if pr > 0.35:
        for i in range(int(5 + 9 * pr)):
            bx = 540 + rng.uniform(-90, 90)
            by = 1180 - rng.uniform(0, 240 * pr) + (t * 40 + i * 90) % 300
            r = 3 + 4 * pr
            d.ellipse([bx - r, by - r, bx + r, by + r], fill=(255, 110, 70, 220))
    return im


def shot_fort(im, t, d0):
    pr = clamp((t - 0.5) / 4.6)
    im = crack_glow(im, pr, t)
    dust(im, t, n=30, seed=12, region=(0, 1100, W, 1900), col=(255, 190, 170), alpha=52)
    im = cam(im, 1.0 + 0.10 * clamp(t / 7.0), 540, 1250)
    shake = 10 * pr * (1 if (t * 7) % 1 < 0.5 else -1)
    return im, shake


def shot_float(im, t, d0):
    d = ImageDraw.Draw(im)
    lx = int(t * 6) % 40
    for i, (fx, fw) in enumerate(((120, 240), (430, 300), (760, 220))):
        base = 1215 + i * 12
        for k in range(9):
            hh = 60 + 40 * math.sin(t * 2.2 + k + i * 2)
            xx = fx + k * (fw / 9) + lx * 0.2
            d.polygon([(xx, base), (xx + fw / 16, base - hh), (xx + fw / 8, base)],
                      fill=(70, 180, 255, 200) if False else (60, 170, 240))
    fl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fl)
    fd.rectangle([0, 1180, W, 1360], fill=CYAN + (90,))
    im.alpha_composite(fl.filter(ImageFilter.GaussianBlur(40)))
    # ছাই ওপরের দিকে ভেসে ওঠে
    rng = np.random.default_rng(5)
    for i in range(46):
        x = (rng.uniform(0, W) + math.sin(t + i) * 18) % W
        y = 1850 - ((rng.uniform(0, 1900) + t * (60 + i * 3)) % 1900)
        r = rng.uniform(2, 5)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(120, 200, 255))
    im = cam(im, 1.02 + 0.06 * clamp((t - 7) / 7.2), 540, 1000)
    return im, 0


def shot_fallen(im, t, d0):
    tt = t - d0
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([40, 1470, 640, 1580], fill=(0, 0, 0, 88))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(22)))
    tw = 0.5 if (t % 3.1) > 2.9 else 0.0
    cel.draw(im, cel.CHAR["thunder"], x=-30, ground=1520, scale=1.0, rot=-74,
             sway=3 * math.sin(t * 1.0), breath=0.5 + 0.5 * math.sin(t * 1.7),
             eyes=0.10, brow=-0.2, tilt=0.08, turn=0.1 + tw * 0.1,
             mouth=0.10 if tw else 0.0, mshape="OO",
             arm_l=(24, 34), arm_r=(-14, 46), fist_l=0.3, fist_r=0.6)
    cel.draw(im, cel.CHAR["web"], x=630, ground=1470, scale=0.62, rot=-86,
             eyes=0.04, brow=0.0, arm_l=(-40, 20), arm_r=(30, -20))
    dust(im, t, n=24, seed=22, region=(0, 900, W, 1800), col=(255, 200, 170), alpha=42)
    im = cam(im, 1.04 + 0.07 * clamp(tt / 6.8), 520, 1500)
    return im, 0


def shot_mist(im, t, d0):
    tt = t - d0
    walk = clamp((tt - 0.4) / 5.2)
    step = math.sin(tt * 2.6) * (0.55 if 0.4 < tt < 6.2 else 0.0)
    look = clamp((tt - 6.4) / 1.6)
    glow = 0.45 + 0.55 * math.sin(tt * 1.4) + 1.1 * look
    cel.draw(im, cel.CHAR["doom"], x=540 + 40 * walk, ground=1610 - 130 * walk,
             scale=0.95 + 0.40 * walk, sway=5 * math.sin(t * 0.9),
             breath=0.5 + 0.5 * math.sin(t * 1.4), step=step,
             tilt=-0.10 * look, turn=0.35 * look, eyes=0.85 + 0.25 * look,
             arm_l=(10 + 6 * look, 8), arm_r=(-8 - 4 * look, 10),
             fist_l=0.65, fist_r=0.5)
    if glow > 0.2:
        g = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(g).ellipse([460, 860, 650, 1010], fill=GREEN + (int(46 * min(1.7, glow)),))
        im.alpha_composite(g.filter(ImageFilter.GaussianBlur(38)))
    dust(im, t, n=32, seed=21, region=(0, 600, W, 1800), col=(150, 255, 190), alpha=58)
    im = cam(im, 1.0 + 0.07 * clamp(tt / 10.4), 540, 1250)
    return im, 0


def shot_close(im, t, d0):
    tt = t - d0
    flare = clamp((tt - 0.6) / 1.6)
    pulse = 0.5 + 0.5 * math.sin(tt * 7.0)
    cel.draw(im, cel.CHAR["doom"], x=540, ground=2300, scale=1.85,
             sway=4 * math.sin(t * 0.8), breath=0.5 + 0.5 * math.sin(t * 1.2),
             tilt=-0.03, turn=0.04, eyes=0.85 + 0.55 * flare,
             arm_l=(14, 12), arm_r=(-12, 14),
             fist_l=0.7 + 0.3 * clamp((tt - 4.2) / 0.5),
             fist_r=0.7 + 0.3 * clamp((tt - 2.0) / 0.5))
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(g)
    gd.ellipse([420, 700, 660, 940], fill=GREEN + (int(50 + 70 * flare + 20 * pulse),))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(50)))
    dust(im, t, n=30, seed=24, region=(0, 500, W, 1700), col=(150, 255, 190), alpha=50)
    im = cam(im, 1.02 + 0.10 * clamp(tt / 6.6), 540, 900)
    return im, 0


def shot_blast(im, t, d0):
    tt = t - d0
    p = clamp(tt / 2.1)
    r = 60 + 520 * (p ** 0.5)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cx, cy = 540, 505
    rr_ = np.random.default_rng(int(tt * 24) + 5)
    ramp = ((1.00, (104, 26, 34)), (0.80, (206, 78, 34)), (0.58, (252, 158, 62)),
            (0.38, (255, 214, 128)), (0.20, (255, 250, 236)))
    for rf, col in ramp:                       # এলোমেলো ব্লব দিয়ে কিনারা ভাঙা
        for k in range(16):
            ang = k / 16 * math.tau
            jit = 1.0 + rr_.uniform(-0.18, 0.20)
            rad = r * rf * jit
            ox = math.cos(ang) * rad * 0.34
            oy = math.sin(ang) * rad * 0.30
            d.ellipse([cx + ox - rad * 0.72, cy + oy - rad * 0.68,
                       cx + ox + rad * 0.72, cy + oy + rad * 0.68], fill=col + (235,))
    lay = lay.filter(ImageFilter.GaussianBlur(3))
    im.alpha_composite(lay)
    gl = lay.filter(ImageFilter.GaussianBlur(48))
    im.alpha_composite(gl.point(lambda v: min(255, int(v * 0.9))))
    # শকওয়েভ রিং
    for i in range(2):
        rr = (r * (1.05 + i * 0.5)) % 1500
        d.ellipse([cx - rr, cy - rr * 0.9, cx + rr, cy + rr * 0.9],
                  outline=(255, 226, 186, 150), width=max(2, int(9 * (1 - p))))
    # ধ্বংসাবশেষ
    rng = np.random.default_rng(9)
    for i in range(40):
        a = rng.uniform(0, math.tau)
        dd = r * rng.uniform(0.7, 1.5)
        x = cx + math.cos(a) * dd
        y = cy + math.sin(a) * dd * 0.9
        s2 = rng.uniform(6, 22)
        d.polygon([(x, y), (x + s2, y + s2 * 0.6), (x + s2 * 0.3, y + s2)],
                  fill=(46, 34, 34), outline=INK, width=4)
    if tt < 0.30:                       # সাদা ঝলক
        im = Image.blend(im, Image.new("RGBA", (W, H), (255, 250, 240, 255)),
                         (0.30 - tt) / 0.30 * 0.92).convert("RGBA")
    im = cam(im, 1.0 + 0.10 * clamp(tt / 6.8), 540, 1000)
    return im, 0


def en_text(im, xy, text, size, color, spacing=0.0, anchor="mm", alpha=255):
    f = ImageFont.truetype(EN_FONT, size)
    d = ImageDraw.Draw(im)
    wid = sum(f.getlength(c) for c in text) + spacing * (len(text) - 1)
    x = xy[0] - wid / 2 if anchor[0] == "m" else xy[0]
    y = xy[1] - size * 0.62 if anchor[1] == "m" else xy[1]
    col = tuple(color) + ((alpha,) if len(color) == 3 else ())
    for c in text:
        d.text((x, y), c, font=f, fill=col)
        x += f.getlength(c) + spacing
    return im


def shot_title(im, t, d0):
    tt = t - d0
    rev = clamp((tt - 0.25) / 0.9)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    a = int(255 * rev)
    en_text(lay, (540, 760), "DOOMSDAY", 132, (244, 242, 246), 4, "mm", a)
    d = ImageDraw.Draw(lay)
    if rev > 0.35:
        d.line([(150, 872), (930, 872)], fill=GOLD + (int(255 * clamp((rev - 0.35) / 0.6)),), width=6)
    en_text(lay, (540, 960), "GROUND ZERO", 84, GOLD, 10, "mm", int(255 * clamp((tt - 0.7) / 0.8)))
    B.draw(lay, (540, 1090), "শেষ দিন শুরু", 62, (238, 236, 240),
           weight=800, anchor="ma")
    im.alpha_composite(lay)
    dust(im, t, n=26, seed=33, region=(0, 300, W, 1800), col=(255, 230, 190), alpha=70)
    im = cam(im, 1.0 + 0.06 * clamp(tt / 7.2), 540, 960)
    return im, 0


def shot_tag(im, t, d0):
    tt = t - d0
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    a1 = clamp(tt / 0.7)
    B.draw(lay, (540, 820), "এটা আর “যদি” নয়।", 74, (240, 238, 242), weight=800, anchor="ma")
    if a1 > 0.5:
        B.draw(lay, (540, 950), "এটা শেষ দিন।", 88, GOLD, weight=800, anchor="ma")
    en_text(lay, (540, 1120), "GROUND ZERO", 56, (216, 212, 220), 14, "mm")
    im.alpha_composite(lay)
    im = cam(im, 1.06, 540, 960)
    return im, 0


SHOT_FN = {"fort": shot_fort, "float": shot_float, "fallen": shot_fallen, "mist": shot_mist,
           "close": shot_close, "blast": shot_blast, "title": shot_title, "tag": shot_tag}
PLATE_FN = {"fort": bg_fort, "float": bg_float, "fallen": bg_alley, "mist": bg_mist,
            "close": bg_mist, "blast": bg_skyline, "title": bg_cosmos, "tag": bg_cosmos}


# ------------------------------------------------------------------ সাবটাইটেল
SUBS = [
    ("n1", ["লালবাগের গম্বুজ চিরে|গম্বুজ", "ধরা দিল রক্তের ফাটল|ফাটল"]),
    ("n2", ["আকাশ মাথা নিচু করে|আকাশ", "বুড়িগঙ্গা জ্বলে নীল আগুনে|নীল আগুনে"]),
    ("n3", ["প্রাচীন দেবতা, জালের নায়ক|দেবতা, নায়ক", "দুজনেই ঝরে পড়লেন রক্তে|রক্তে"]),
    ("n4", ["সবুজ কুয়াশা চিরে|সবুজ কুয়াশা", "ধাতব মুখোশ পরে... তিনি নামলেন|ধাতব মুখোশ"]),
    ("n5", ["ঢাকার আকাশ ভেঙে নামল|ঢাকার আকাশ", "মহাজাগতিক বিস্ফোরণ|মহাজাগতিক বিস্ফোরণ"]),
    ("n6", ["এটা আর “যদি” নয়|“যদি”", "এটা... শেষ দিন|শেষ দিন"]),
]


def build_subs():
    out = []
    for cid, at in VO:
        end = END[cid]
        items = SUBS[[c for c, _ in VO].index(cid)][1]
        tot = sum(len(x.split("|")[0]) for x in items) or 1
        cur = at
        for it in items:
            txt, kw = it.split("|")
            share = (end - 0) * len(txt) / tot
            b = cur + max(0.9, share)
            out.append((cur, b, txt, [k.strip() for k in kw.split(",")]))
            cur = b
    return out


SUB_TL = build_subs()


def draw_sub(im, t):
    if t > 51.4:
        return im
    for (a, b, txt, keys) in SUB_TL:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.10:
                al = (t - a) / 0.10
            if t > b - 0.10:
                al = max(0.0, (b - t) / 0.10)
            size = 54
            words = txt.split()
            gap = B.width(" ", size)
            wid = [B.width(w, size) for w in words]
            total = sum(wid) + gap * (len(words) - 1)
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            d.rounded_rectangle([W / 2 - total / 2 - 26, 1648, W / 2 + total / 2 + 26, 1732],
                                radius=18, fill=(10, 8, 12, int(120 * al)))
            x = W / 2 - total / 2
            for i, w in enumerate(words):
                col = GOLD if any(k in w or w in k for k in keys) else (250, 248, 246)
                B.draw(lay, (x + 3, 1668 + 3), w, size, (0, 0, 0), weight=800, anchor="la")
                B.draw(lay, (x, 1668), w, size, col + (int(255 * al),), weight=800, anchor="la")
                x += wid[i] + gap
            im.alpha_composite(lay)
            break
    return im


# ------------------------------------------------------------------ ফ্রেম
def frame(t):
    key, d0, d1 = shot_at(t)
    im = plate(PLATE_FN[key])
    im, shake = SHOT_FN[key](im, t, d0)
    if shake:
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0)) if False else im
    im = im.convert("RGB")
    im = im.transform((W, H), Image.AFFINE, (1, 0, shake, 0, 1, 0), resample=Image.BILINEAR) if shake else im
    im = vignette(im)
    im = draw_sub(im.convert("RGBA"), t).convert("RGB")
    a = 0.0
    if t < 0.6:
        a = 1 - t / 0.6
    if t > DUR - 1.6:
        a = max(a, (t - (DUR - 1.6)) / 1.6)
    return fade(im, a).convert("RGB")


# ------------------------------------------------------------------ অডিও
def riser(n, dur=2.0, f0=90, f1=900, amp=0.22):
    ln = int(dur * SR)
    x = np.arange(ln) / SR
    fr = f0 * (f1 / f0) ** (x / dur)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    env = (x / dur) ** 2.2
    return (np.sin(ph) * env * amp).astype(np.float32), ln


def boom(dur=2.6, amp=1.0, f=46):
    ln = int(dur * SR)
    x = np.arange(ln) / SR
    rng = np.random.default_rng(3)
    b = (np.sin(2 * np.pi * f * np.exp(-x * 1.2) * x) * np.exp(-x * 1.9) * 0.85
         + rng.standard_normal(ln) * np.exp(-x * 7) * 0.22)
    return b.astype(np.float32), ln


def _ramp(t0, t1, fade=0.2):
    """t0..t1 উইন্ডোতে ১, কিনারায় ফেড।"""
    n = int(DUR * SR)
    t = np.arange(n) / SR
    a = np.clip((t - t0) / fade, 0, 1) * np.clip((t1 - t) / fade, 0, 1)
    return a.astype(np.float32)


def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(11)
    mix = np.zeros(n, np.float32)
    # সাইরেন (পুরো ট্রেইলার, ধীরে বাড়ে)
    sire = (0.055 * np.sin(2 * np.pi * (300 + 200 * np.sin(2 * np.pi * 0.21 * t)) * t)
            * (0.5 + 0.5 * np.sin(2 * np.pi * 0.17 * t)))
    mix += sire.astype(np.float32)
    # লো ড্রোন + সাব
    mix += (0.115 * np.sin(2 * np.pi * 38 * t) + 0.065 * np.sin(2 * np.pi * 57 * t)
            + 0.035 * np.sin(2 * np.pi * 76.5 * t)).astype(np.float32)
    # বাতাস
    mix += (np.convolve(rng.standard_normal(n), np.ones(500) / 500, mode="same") * 0.32).astype(np.float32)
    # হার্টবিট (৭–২১ ও ৫২–৬০)
    for seg in ((7.0, 20.8), (52.0, 59.2)):
        tt = seg[0]
        while tt < seg[1]:
            for off, g in ((0.0, 0.55), (0.24, 0.35)):
                ln = int(0.20 * SR)
                x = np.arange(ln) / SR
                hb = np.sin(2 * np.pi * 62 * x) * np.exp(-x * 24) * g
                i = int((tt + off) * SR)
                if i + ln < n:
                    mix[i:i + ln] += hb.astype(np.float32)
            tt += 0.92
    # ধাতব পদক্ষেপ (ডুমের শট)
    for at in (21.9, 23.4, 25.0, 26.6, 28.2):
        ln = int(0.34 * SR)
        x = np.arange(ln) / SR
        th = (np.sin(2 * np.pi * 68 * x) * np.exp(-x * 15) * 0.62
              + rng.standard_normal(ln) * np.exp(-x * 26) * 0.26)
        i = int(at * SR)
        mix[i:i + ln] += th.astype(np.float32)
    # রাইজার → বিস্ফোরণ
    r, ln = riser(n, 3.4, 70, 1200, 0.26)
    i = int((38.0 - 3.4) * SR)
    mix[i:i + ln] += r
    b, ln = boom(3.2, 1.0, 44)
    i = int(38.0 * SR)
    m = min(ln, n - i)
    mix[i:i + m] += b[:m] * 1.0
    # সাব-ড্রপ + টাইটেল স্বর
    b2, ln = boom(2.4, 0.55, 34)
    i = int(44.8 * SR)
    m = min(ln, n - i)
    mix[i:i + m] += b2[:m]
    env = np.clip((t - 44.8) / 1.5, 0, 1) * np.clip((52.4 - t) / 1.2, 0, 1)
    pad = (0.06 * np.sin(2 * np.pi * 55 * t) * env).astype(np.float32)
    mix += pad
    # শেষ আঘাত
    b3, ln = boom(3.6, 0.9, 40)
    i = int(58.4 * SR)
    m = min(ln, n - i)
    mix[i:i + m] += b3[:m]
    # ---------- ডাকিং: VO চলাকালীন বেড নামে
    duck = np.ones(n, np.float32)
    for cid, at in VO:
        a0, a1 = at - 0.18, at + END[cid] + 0.22
        duck += (0.30 - 1.0) * _ramp(a0, a1, 0.16)
    duck = np.clip(duck, 0.30, 1.0)
    mix *= duck * 0.86
    # VO (রিভার্ব সহ)
    for cid, at in VO:
        a = AUD[cid]
        wet = np.convolve(a, np.ones(1400) / 1400, mode="same") * 0.5
        sig = (a + wet * 0.26).astype(np.float32)
        i = int(at * SR)
        m = min(len(sig), n - i)
        mix[i:i + m] += sig[:m] * 2.45
    # সফট-ক্লিপ
    mix = np.tanh(mix * 1.15)
    mix[0:int(0.4 * SR)] *= np.linspace(0, 1, int(0.4 * SR))
    tail = int(1.0 * SR)
    mix[-tail:] *= np.linspace(1, 0, tail)
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.93
    p = os.path.join(BUILD, "dd2-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ------------------------------------------------------------------ রেন্ডার
def remux():
    wav = build_audio()
    out = os.path.join(BUILD, "doomsday-ground-zero.mp4")
    tmp = os.path.join(BUILD, "_rmx.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", out, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", tmp])
    os.replace(tmp, out)
    print("remux rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def render():
    wav = build_audio()
    vid = os.path.join(BUILD, "_dd2f.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
                           "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    for f in range(NFR):
        pr.stdin.write(frame(f / FPS).convert("RGB").tobytes())
        if f % 240 == 0:
            print(f"  {f}/{NFR}", flush=True)
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "doomsday-ground-zero.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("done rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def qa():
    os.makedirs("/tmp/dd2qa", exist_ok=True)
    for t in (1.5, 4.5, 9.0, 17.5, 26.0, 35.0, 39.0, 41.0, 47.0, 55.0):
        frame(t).save(f"/tmp/dd2qa/f{t:05.1f}.png")
    print("qa ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    if cmd == "qa":
        qa()
    elif cmd == "remux":
        remux()
    else:
        render()
