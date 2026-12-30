"""ifone.py — "IF ONE MINUTE / যদি এক মিনিট" (৯০ s) ফ্রেম-ইঞ্জিন।

    python3 ifone.py sheet     → build/ifone-check*.png (কী-ফ্রেম শিট)
    python3 ifone.py seg 0 6   → build/ifone/seg-*.mp4 (রেন্ডার)
"""

import glob
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

import bntext as B
import sk
from ifone_audio import LINE_START, TEMPO, DUR

W, H, FPS = sk.W, sk.H, 24
HERE = os.path.dirname(os.path.abspath(__file__))
AST = os.path.join(HERE, "..", "assets", "ifone")
BUILD = os.path.join(HERE, "build")
NFR = int(round(DUR * FPS))

BODY = (238, 242, 250)
SAM = dict(col=BODY, dress=dict(shirt=(228, 232, 240), pant=(48, 54, 72), shoe=(26, 26, 30)))
GRAND = dict(col=BODY, dress=dict(shirt=(150, 138, 116), pant=(58, 56, 50), shoe=(30, 26, 22)))
EINST = dict(col=BODY, hair="long", dress=dict(shirt=(198, 204, 214), pant=(60, 62, 74), shoe=(28, 28, 32)))
VICT = dict(col=BODY, dress=dict(shirt=(104, 108, 122), pant=(44, 46, 56), shoe=(24, 24, 28)))
MOM = dict(col=BODY, hair="long", dress=dict(shirt=(146, 138, 158), pant=(52, 50, 62), shoe=(26, 24, 28)))
SHADOW = dict(col=(10, 10, 14), dress=dict(shirt=(10, 10, 14), pant=(8, 8, 10), shoe=(6, 6, 8)))

SHOTS = [("hook", 0.00, 6.60), ("dig", 6.60, 14.95), ("cash", 14.95, 18.05),
         ("chalk", 18.05, 21.25), ("police", 21.25, 24.25), ("mirror", 24.25, 33.20),
         ("mother", 33.20, 38.50), ("shadows", 38.50, 46.60), ("hammer", 46.60, 56.65),
         ("midnight", 56.65, 67.45), ("rewind", 67.45, 75.60), ("pit", 75.60, 81.20),
         ("endcard", 81.20, 90.00)]


# ---------------------------------------------------------------- অডিও ডেটা
_MOUTH = None


def mouth_at(t):
    global _MOUTH
    if _MOUTH is None:
        _MOUTH = {}
        for name, at in LINE_START.items():
            p = os.path.join(AST, "vo", name + ".wav")
            if os.path.exists(p):
                e = sk.envelope(p, fps=FPS)
                _MOUTH[name] = (at, e)
    for name, (at, e) in _MOUTH.items():
        i = int((t - at) * FPS * TEMPO)
        if 0 <= i < len(e):
            return float(e[i])
    return 0.0


# ---------------------------------------------------------------- প্লেট
_PC = {}


def plate(name, zoom=1.0, ox=0.0, oy=0.0, dim=1.0, grade=None, tint=None, tint_amt=0.0):
    key = (name, round(zoom, 3), round(ox, 3), round(oy, 3), round(dim, 3), grade, tint, round(tint_amt, 2))
    if key in _PC:
        return _PC[key].copy()
    p = os.path.join(AST, name + ".png")
    im = Image.open(p).convert("RGB").resize((W, H), Image.LANCZOS)
    if zoom > 1.001 or ox or oy:
        w, h = int(W / zoom), int(H / zoom)
        cx = int(W * 0.5 + ox * W)
        cy = int(H * 0.5 + oy * H)
        x0 = int(np.clip(cx - w / 2, 0, W - w))
        y0 = int(np.clip(cy - h / 2, 0, H - h))
        im = im.crop((x0, y0, x0 + w, y0 + h)).resize((W, H), Image.LANCZOS)
    if grade:
        im = sk.grade(im, **grade)
    if tint and tint_amt > 0:
        t = Image.new("RGB", (W, H), tint)
        im = Image.blend(im, t, tint_amt)
    if dim < 0.999:
        im = Image.eval(im, lambda v: int(v * dim))
    _PC[key] = im
    return im.copy()


# ---------------------------------------------------------------- ফিগার
def fig(im, ch, x, ground, scale=1.0, alpha=1.0, shade=1.0, rim=(150, 200, 255),
        rim_amt=0.7, shadow=True, **pkw):
    p = sk.pose(**pkw)
    p["x"] = x
    lay, mask, feet = sk.figure(p, ch, ground=ground, scale=scale, alpha=alpha, shade=shade)
    if shadow:
        sk.shadow(im, x, feet + 2, w=180 * scale, h=26 * scale, a=int(150 * alpha))
    if rim:
        sk.rim_light(lay, mask, col=rim, d=(7, -9), blur=2.2, amt=rim_amt)
    im.alpha_composite(lay)
    return feet


def eyes_for(t, seed=0.0):
    b = sk.blink_at(t, seed=seed)
    return 1.0 if b > 0.5 else (0.5 if b > 0.2 else 0.0)


# ---------------------------------------------------------------- টেক্সট
def _text_layer(size, lines, fsize, col, weight=700, gap=1.45, align="center"):
    tmp = Image.new("RGBA", (size[0], size[1] * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    lh = fsize * gap
    y = size[1]
    for ln in lines:
        B.draw(tmp, (size[0] / 2, y), ln, fsize, col, weight, anchor="ma")
        y += lh
    bb = tmp.getbbox()
    if not bb:
        return None
    return tmp.crop(bb)


def text_block(im, lines, y, fsize, col=(255, 255, 255), weight=700, outline=5,
               alpha=1.0, glow=None, anchor="center"):
    if isinstance(lines, str):
        lines = [lines]
    lay = _text_layer((W, 260), lines, fsize, col, weight)
    if lay is None:
        return
    x = int(W / 2 - lay.width / 2) if anchor == "center" else int(40)
    y0 = int(y - lay.height / 2)
    if glow:
        halo = Image.new("RGBA", lay.size, glow + (0,))
        halo.putalpha(lay.split()[-1].point(lambda v: int(v * 0.85)))
        halo = halo.filter(ImageFilter.GaussianBlur(fsize * 0.35))
        for g in (2.2, 1.5, 0.9):
            tmp = halo.copy()
            tmp.putalpha(halo.split()[-1].point(lambda v: int(v * min(1.0, g) * alpha)))
            im.alpha_composite(tmp, (x, y0))
    if outline:
        m = lay.split()[-1]
        om = m.filter(ImageFilter.MaxFilter(outline * 2 + 1))
        o = Image.new("RGBA", lay.size, (0, 0, 0, 0))
        o.putalpha(om.point(lambda v: int(v * alpha * 0.95)))
        im.alpha_composite(o, (x, y0))
    lay = lay.copy()
    lay.putalpha(lay.split()[-1].point(lambda v: int(v * alpha)))
    im.alpha_composite(lay, (x, y0))


CUES = {}


def _cues():
    """লাইনের লেখা → ছোট ছোট সাবটাইটেল কিউ (অক্ষর-অনুপাতে সময় ভাগ)।"""
    if CUES:
        return CUES
    txt = {
        "l1": ["কী হতো, যদি মৃত কোনো মানুষের সাথে", "ঠিক এক মিনিট কথা বলার সুযোগ তুমি পেতে?"],
        "l2": ["মিট স্যাম। সে একটা ফোন পেয়েছে,", "যেটা দিয়ে কবরের ওপারে কল করা যায়।", "টাইমার মাত্র ৬০ সেকেন্ড।"],
        "l3": ["প্রথম সপ্তাহেই স্যাম ধনী, জিনিয়াস,", "আর দুনিয়ার সবচেয়ে বড় হিরো।", "কিন্তু প্রকৃতি কখনো বিনা মূল্যে কিছু দেয় না।"],
        "l4": ["টুইস্ট! মৃতদের সাথে প্রতি এক মিনিট", "কথা বলার দাম—", "এই ফোন তার আয়ু থেকে কেটে নিচ্ছিল", "ঠিক দশটা বছর!"],
        "l5": ["মৃতরা একবার যার কণ্ঠ চিনে ফেলে,", "তাকে আর একা ছাড়ে না।"],
        "l6": ["সে পাগলের মতো হাতুড়ি দিয়ে", "ফোনটা ভাঙতে গেল।", "ফোনে একটা আঁচড়ও পড়ল না—", "উল্টো ভেঙে গেল তার নিজের হাত।"],
        "l7": ["মাঝরাতে ফোনটা নিজে নিজেই বেজে উঠল।", "কলার আইডিতে ভেসে উঠল তার নিজের নাম।", "স্যাম ওপারে কারোর নিশ্বাস শুনতে পেল।"],
        "l8": ["ওপার থেকে তার নিজের গলা বলল—", "“স্যাম, তুই এখনো বুঝিসনি।”", "ডে ওয়ানে ফোন তোলার সময়ই", "মাথায় পাথর পড়ে সে মারা গিয়েছিল!"],
        "l9": ["সে কোনোদিন জীবিতদের দুনিয়ায় ফিরেনি।", "এই ফোন ছিল নরকের এক অন্তহীন লুপ।"],
        "l10": ["যদি সত্যিই এই ফোন তোমার সামনে বেজে ওঠে—", "এক মিনিটের জন্য তুমি কাকে কল করবে?", "কমেন্টে লেখো: ১, ২ নাকি ৩"],
    }
    dur = {"l1": 6.07, "l2": 8.01, "l3": 8.96, "l4": 8.51, "l5": 4.96,
           "l6": 7.76, "l7": 9.77, "l8": 10.48, "l9": 7.75, "l10": 8.85}
    for k, rows in txt.items():
        at = LINE_START[k]
        tot = sum(len(r) for r in rows)
        t = at
        for r in rows:
            d = dur[k] * len(r) / tot
            CUES.setdefault("list", []).append((t, t + d, r))
            t += d
    return CUES


def subtitle(im, t):
    for a, b, txt in _cues()["list"]:
        if a - 0.05 <= t < b:
            fade = min(1.0, (t - a) / 0.12, (b - t) / 0.10)
            text_block(im, txt, H - 196, 46, (255, 255, 255), 700, outline=6,
                       alpha=float(np.clip(fade, 0, 1)))
            return


def neon(im, txt, y, size, col=(255, 46, 62), alpha=1.0, weight=700, flick=0.0):
    if flick > 0:
        alpha *= 1.0 if math.sin(flick * 43.0) > -0.2 else 0.35
    text_block(im, txt, y, size, col, weight, outline=6, alpha=alpha, glow=col)


def hud_day(im, day, t_in, alpha=1.0):
    """উপরের ডান কোণে DAY কাউন্টার।"""
    lay = Image.new("RGBA", (W, 300), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([W - 330, 130, W - 60, 250], radius=16, outline=(255, 70, 80, 220),
                        width=3, fill=(10, 8, 12, 160))
    B.draw(lay, (W - 195, 156), "DAY", 30, (255, 96, 96), 700, anchor="ma")
    B.draw(lay, (W - 195, 218), str(day), 62, (255, 255, 255), 700, anchor="ma")
    lay.putalpha(lay.split()[-1].point(lambda v: int(v * alpha)))
    im.alpha_composite(lay, (0, 0))


def hud_timer(im, secs, t_in, alpha=1.0):
    lay = Image.new("RGBA", (W, 240), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([60, 120, 400, 270], radius=18, outline=(255, 70, 70, 210),
                        width=3, fill=(12, 6, 8, 170))
    B.draw(lay, (230, 148), "TIMER", 26, (255, 120, 120), 700, anchor="ma")
    col = (255, 255, 255) if secs > 10 else (255, 70, 60)
    B.draw(lay, (230, 214), "00:%02d" % max(0, secs), 56, col, 700, anchor="ma")
    lay.putalpha(lay.split()[-1].point(lambda v: int(v * alpha)))
    im.alpha_composite(lay, (0, 0))


# ---------------------------------------------------------------- FX
def flash(im, k):
    if k <= 0.01:
        return im
    fill = (255, 255, 255) if im.mode == "RGB" else (255, 255, 255, 255)
    w = Image.new(im.mode, (W, H), fill)
    return Image.blend(im, w, float(np.clip(k, 0, 1)))


def shake(im, amt, seed=0):
    if amt < 0.5:
        return im
    r = np.random.default_rng(seed)
    dx, dy = r.uniform(-amt, amt), r.uniform(-amt, amt)
    return im.transform((W, H), Image.AFFINE, (1, 0, dx, 0, 1, dy), resample=Image.BILINEAR)


def glitch(im, seed=0, amt=0.5):
    r = np.random.default_rng(seed)
    mode = im.mode
    a = np.asarray(im.convert("RGB")).copy()
    for _ in range(int(4 + 8 * amt)):
        y = int(r.uniform(0, H - 20))
        h = int(r.uniform(6, 54))
        dx = int(r.uniform(-1, 1) * 90 * amt)
        a[y:y + h] = np.roll(a[y:y + h], dx, axis=1)
    out = Image.fromarray(a)
    if amt > 0.4:
        r1, g1, b1 = out.split()
        d = max(1, int(6 * amt))
        out = Image.merge("RGB", (ImageChops.offset(r1, d, 0), g1, ImageChops.offset(b1, -d, 0)))
    return out.convert(mode)


def scanlines(im, amt=0.18):
    ov = Image.new("RGBA", t_size := (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for y in range(0, H, 4):
        d.line([(0, y), (W, y)], fill=(0, 0, 0, int(255 * amt)))
    im.alpha_composite(ov)
    return im


def blood_floor(im, t, level):
    """নিচ থেকে রক্ত ওঠে + ঢেউ।"""
    if level <= 0.01:
        return im
    top = int(H * (1.0 - 0.55 * level))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    pts = [(0, H)]
    for x in range(0, W + 1, 12):
        yy = top + 26 * math.sin(x / 90.0 + t * 2.2) + 12 * math.sin(x / 37.0 - t * 3.1)
        pts.append((x, yy))
    pts.append((W, H))
    d.polygon(pts, fill=(96, 8, 14, 236))
    d.line(pts[1:-1], fill=(176, 28, 34, 255), width=5)
    im.alpha_composite(lay)
    hl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(hl)
    for i in range(7):
        yy = top + 40 + i * 26
        d2.line([(0, yy), (W, yy)], fill=(220, 90, 90, 22))
    im.alpha_composite(hl.filter(ImageFilter.GaussianBlur(3)))
    return im


def phone_icon(im, x, y, s=1.0, glow=1.0, t=0.0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x - 96 * s, y - 62 * s, x + 96 * s, y + 62 * s], radius=26 * s,
                        fill=(26, 10, 12, 255), outline=(190, 40, 44, 255), width=int(4 * s))
    d.rounded_rectangle([x - 66 * s, y - 26 * s, x + 66 * s, y + 34 * s], radius=12 * s,
                        fill=(40, 16, 18, 255), outline=(150, 34, 38, 255), width=int(3 * s))
    d.ellipse([x - 34 * s, y - 18 * s, x + 34 * s, y + 46 * s], outline=(230, 70, 70, 255),
              width=int(4 * s))
    for i in range(6):
        a = i * math.pi / 3
        d.ellipse([x + 22 * s * math.cos(a) - 5 * s, y + 14 * s + 22 * s * math.sin(a) - 5 * s,
                   x + 22 * s * math.cos(a) + 5 * s, y + 14 * s + 22 * s * math.sin(a) + 5 * s],
                  fill=(230, 70, 70, 255))
    if glow:
        g = lay.filter(ImageFilter.GaussianBlur(26 * s))
        g.putalpha(g.split()[-1].point(lambda v: int(v * 0.7 * glow)))
        im.alpha_composite(g)
    im.alpha_composite(lay)


def ghost_face(im, x, y, r, alpha=0.35, mouth=0.9, seed=0.0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([x - r, y - r * 1.15, x + r, y + r * 1.15], fill=(196, 204, 226, int(235 * alpha)))
    d.ellipse([x - r * 0.42, y - r * 0.30, x - r * 0.16, y + r * 0.02],
              fill=(12, 10, 16, int(240 * alpha)))
    d.ellipse([x + r * 0.16, y - r * 0.30, x + r * 0.42, y + r * 0.02],
              fill=(12, 10, 16, int(240 * alpha)))
    d.ellipse([x - r * 0.26, y + r * 0.30, x + r * 0.26, y + r * 0.30 + r * 0.60 * mouth],
              fill=(12, 10, 16, int(240 * alpha)))
    lay = lay.filter(ImageFilter.GaussianBlur(r * 0.10))
    im.alpha_composite(lay)


def dust(im, t, n=90, seed=5, col=(200, 214, 236), alpha=40):
    r = np.random.default_rng(seed)
    xs = r.uniform(0, W, n)
    ys = r.uniform(0, H, n)
    sp = r.uniform(18, 70, n)
    ph = r.uniform(0, 6.28, n)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(n):
        x = (xs[i] + 26 * math.sin(t * 0.8 + ph[i])) % W
        y = (ys[i] - sp[i] * t) % H
        rr = 1.2 + 1.8 * ((i * 37) % 11) / 11.0
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col + (alpha,))
    im.alpha_composite(lay)
    return im


def post(im, t, frame, cold=0.6, grain=4.0, vig=0.45):
    im = sk.grain(im.convert("RGB"), seed=frame, amount=grain)
    im = sk.vignette(im, vig).convert("RGBA")
    return im


# ---------------------------------------------------------------- শট
def s_hook(im, tl, t, f):
    im = plate("hook-plate", zoom=1.02 + 0.14 * min(1, tl / 6.6), dim=0.98).convert("RGBA")
    # বুথের ভেতরের অন্ধকার (গ্লাসের ভেতরেই সীমিত)
    bx, by = 540, 1040
    dark = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dk = ImageDraw.Draw(dark)
    dk.rounded_rectangle([bx - 96, by - 210, bx + 96, by + 196], radius=10, fill=(5, 3, 5, 225))
    im.alpha_composite(dark)
    # ভাঙা কাঁচ — ফাটল ও কাঁচের টুকরো
    cr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dc = ImageDraw.Draw(cr)
    r0 = np.random.default_rng(7)
    for i in range(11):
        a = r0.uniform(0, 6.28)
        rr = r0.uniform(40, 150)
        dc.line([(bx + 10, by - 20), (bx + 10 + rr * math.cos(a), by - 20 + rr * math.sin(a))],
                fill=(214, 232, 255, 150), width=2)
    for i in range(9):
        a = r0.uniform(0, 6.28)
        rr = r0.uniform(24, 70)
        cc = (bx + 10 + rr * math.cos(a), by - 20 + rr * math.sin(a))
        dc.polygon([cc, (cc[0] + 20, cc[1] + 6), (cc[0] + 6, cc[1] + 22)],
                   fill=(206, 226, 250, 120))
    im.alpha_composite(cr)
    # হাত — কাঁচ ভেঙে বেরিয়ে দর্শকের দিকে (ফোরশর্টেনড)
    if tl > 0.62:
        u = min(1.0, (tl - 0.62) / 0.55)
        e = sk.ease_out(u)
        jab = 4.0 * math.sin(tl * 24) * e
        wrist = (bx - 6, by + 150)
        palm = (bx + 4 + 18 * e, by + 40 - 60 * e + jab)
        pr = 40 + 16 * e
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        # হাতা + কবজি
        d.line([wrist, palm], fill=(12, 10, 14, 255), width=int(52 + 18 * e))
        d.line([wrist, palm], fill=(236, 240, 248, 255), width=int(34 + 12 * e))
        # তালু
        d.ellipse([palm[0] - pr, palm[1] - pr * 0.92, palm[0] + pr, palm[1] + pr * 0.92],
                  fill=(240, 244, 251, 255), outline=(16, 10, 12, 255), width=6)
        # চার আঙুল সামনের দিকে (ছোট, ফোরশর্টেনড)
        for k in range(4):
            a0 = -1.9 + k * 0.30
            fx = palm[0] + pr * 0.78 * math.cos(a0)
            fy = palm[1] + pr * 0.78 * math.sin(a0) - pr * 0.30
            d.line([(palm[0] + pr * 0.25 * math.cos(a0), palm[1] + pr * 0.25 * math.sin(a0) - pr * 0.25),
                    (fx, fy - 10)], fill=(240, 244, 251, 255), width=13, joint="curve")
            d.ellipse([fx - 7, fy - 17, fx + 7, fy - 3], fill=(240, 244, 251, 255))
        # বুড়ো আঙুল
        d.line([(palm[0] + pr * 0.55, palm[1] - pr * 0.05),
                (palm[0] + pr * 1.15, palm[1] - pr * 0.45)], fill=(240, 244, 251, 255), width=16)
        glow = lay.filter(ImageFilter.GaussianBlur(15))
        glow.putalpha(glow.split()[-1].point(lambda v: int(v * 0.4)))
        im.alpha_composite(glow)
        im.alpha_composite(lay)
        # সামনে কাঁচের ফ্রেম-বার (হাত ভেদ করে এসেছে বোঝায়)
        fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        df = ImageDraw.Draw(fr)
        df.line([(bx - 96, by + 60), (bx + 96, by + 60)], fill=(58, 16, 20, 235), width=12)
        df.line([(bx + 96, by - 210), (bx + 96, by + 196)], fill=(58, 16, 20, 235), width=10)
        im.alpha_composite(fr)
    # লাল চোখ
    for sx in (-1, 1):
        ex = bx + sx * 46
        ey = by - 150 + 5 * math.sin(tl * 2.2)
        gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(gl)
        d.ellipse([ex - 20, ey - 13, ex + 20, ey + 13], fill=(255, 46, 46, 255))
        b = gl.filter(ImageFilter.GaussianBlur(16))
        im.alpha_composite(b)
        im.alpha_composite(gl)
    # নিয়ন টাইটেল
    na = float(np.clip((tl - 0.30) / 0.35, 0, 1))
    neon(im, "WHAT IF…?", 360 + int(10 * math.sin(tl * 3)), 128, (255, 44, 58), na,
         flick=tl if tl > 2.2 else 0.0)
    if tl > 0.55:
        text_block(im, "যদি এক মিনিট", 470, 54, (255, 210, 210), 600,
                   outline=6, alpha=float(np.clip((tl - 0.55) / 0.4, 0, 1)))
    if tl < 0.35:
        im = flash(im, 1.0 - tl / 0.35)
    im = shake(im, 6 if 0.7 < tl < 1.5 else 1.5, seed=f)
    return im


def s_dig(im, tl, t, f):
    im = plate("p2-dig", zoom=1.0 + 0.10 * (tl / 8.35)).convert("RGBA")
    # স্যাম: ঢুকে 걸어와 খোঁড়ে
    if tl < 1.9:
        u = tl / 1.9
        walkp = sk.walk((t * 1.9) % 1.0, stride=1.0, arm=1.0)
        walkp.update(x=180 + 380 * u, turn=0.9, lean=7)
        fig(im, SAM, 180 + 380 * u, 1620, 1.32, rim=(170, 200, 255),
            ll_u=walkp["ll_u"], ll_f=walkp["ll_f"], rl_u=walkp["rl_u"], rl_f=walkp["rl_f"],
            la_u=walkp["la_u"], la_f=walkp["la_f"], ra_u=walkp["ra_u"], ra_f=walkp["ra_f"],
            hip=walkp["hip"], lean=7, turn=0.9, head=-2, bob=walkp["bob"],
            eyes=eyes_for(t, 0.3), mood=0.1)
    else:
        dig = 0.5 + 0.5 * math.sin((tl - 1.9) * 5.0)
        kneeling = tl < 4.2
        fig(im, SAM, 470, 1620, 1.32, rim=(170, 200, 255),
            ll_u=58 if kneeling else 10, ll_f=-96 if kneeling else -8,
            rl_u=-26 if kneeling else -8, rl_f=-58 if kneeling else 6,
            la_u=(44 + 26 * dig) if tl < 6.4 else 40, la_f=(-18 - 14 * dig) if tl < 6.4 else -104,
            ra_u=(38 + 22 * dig) if tl < 6.4 else 34, ra_f=(-14 - 10 * dig) if tl < 6.4 else -96,
            lean=(30 if kneeling else 8) + 8 * dig, head=(16 if kneeling else 2), turn=0.75,
            eyes=eyes_for(t, 0.4), mood=0.2 if tl < 6.4 else 0.7, mouth=0.0)
        # মাটি উড়ছে
        if tl < 4.6:
            r = np.random.default_rng(int(t * 24))
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            for i in range(22):
                u = (t * 2.6 + i * 0.13) % 1.0
                x = 560 + r.uniform(-40, 40) + 150 * u
                y = 1560 - 220 * u + 620 * u * u
                rr = 7 * (1 - u) + 2
                d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(18, 16, 14, int(230 * (1 - u))))
            im.alpha_composite(lay)
    # ফোন
    ph_y = 1500
    vis = float(np.clip((tl - 3.6) / 0.5, 0, 1))
    if vis > 0:
        lift = float(np.clip((tl - 5.6) / 1.2, 0, 1))
        px, py = 760, ph_y - 150 * sk.ease(lift)
        sc = 1.0 + 0.5 * sk.ease(lift)
        phone_icon(im, px, py, 0.95 * sc, glow=0.7 + 0.3 * math.sin(tl * 6), t=tl)
        if vis < 1:
            im = flash(im, (1 - vis) * 0.5)
    hud_day(im, 1, tl, alpha=float(np.clip((tl - 5.0) / 0.6, 0, 1)))
    im = dust(im, t, 70, 3)
    im = shake(im, 2.0 if 4.2 < tl < 4.9 else 0.8, seed=f)
    return im


def s_cash(im, tl, t, f):
    im = plate("p3-cash", zoom=1.0 + 0.08 * tl).convert("RGBA")
    op = float(np.clip((tl - 0.15) / 0.5, 0, 1))
    fig(im, SAM, 540, 1600, 1.05, rim=(255, 210, 150),
        ll_u=54, ll_f=-92, rl_u=-28, rl_f=-46,
        la_u=52 + 84 * op, la_f=-24 - 26 * op, ra_u=46 + 88 * op, ra_f=-20 - 30 * op,
        lean=28 - 16 * op, head=18 - 32 * op, turn=0.35,
        eyes=0.0 if 0.2 < tl < 0.35 else 1.0, mouth=0.5, mood=0.85, brow=-0.2)
    if tl > 0.3:
        r = np.random.default_rng(9)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for i in range(34):
            u = ((tl * 0.8 + i * 0.07) % 1.0)
            x = 540 + r.uniform(-220, 220)
            y = 1480 - 320 * u
            d.rectangle([x - 9, y - 5, x + 9, y + 5], fill=(250, 226, 150, int(230 * (1 - u))))
        im.alpha_composite(lay)
    hud_day(im, 3, tl, 1.0)
    return im


def s_chalk(im, tl, t, f):
    im = plate("p4-chalk", zoom=1.0 + 0.07 * tl).convert("RGBA")
    fig(im, EINST, 360, 1620, 1.05, rim=(190, 220, 255),
        ll_u=6, ll_f=-6, rl_u=-6, rl_f=4,
        la_u=78 + 8 * math.sin(t * 2.0), la_f=-18, ra_u=18, ra_f=14,
        lean=-6, head=-8, turn=0.8, eyes=eyes_for(t, 1.7), mouth=mouth_at(t),
        mood=0.35, brow=0.25)
    fig(im, SAM, 760, 1620, 1.0, rim=(190, 220, 255),
        ll_u=6, ll_f=-5, rl_u=-5, rl_f=3,
        la_u=12, la_f=18, ra_u=-10, ra_f=16,
        lean=4, head=-12, turn=-0.7, eyes=eyes_for(t, 2.9), mood=0.6, mouth=0.0)
    hud_day(im, 5, tl, 1.0)
    im = dust(im, t, 80, 11)
    return im


def s_police(im, tl, t, f):
    im = plate("p5-police", zoom=1.02 + 0.08 * tl).convert("RGBA")
    fig(im, VICT, 380, 1640, 1.0, rim=(180, 210, 255),
        ll_u=4, ll_f=-4, rl_u=-4, rl_f=3,
        la_u=62 + 10 * math.sin(t * 2.4), la_f=-58, ra_u=16, ra_f=12,
        lean=8, head=6, turn=0.7, eyes=eyes_for(t, 3.1), mouth=mouth_at(t), mood=-0.3)
    fig(im, SAM, 720, 1640, 1.0, rim=(255, 160, 150),
        ll_u=5, ll_f=-5, rl_u=-5, rl_f=4,
        la_u=10, la_f=16, ra_u=-8, ra_f=14,
        lean=6, head=-10, turn=-0.65, eyes=eyes_for(t, 4.4), mouth=0.0, mood=0.5)
    # ফ্ল্যাশবাল্ব
    for i, at in enumerate((0.3, 1.2, 2.1)):
        if 0 <= tl - at < 0.18:
            im = flash(im, 0.55 * (1 - (tl - at) / 0.18))
    neon(im, "NATIONAL HERO", 940, 64, (255, 64, 72), float(np.clip((tl - 0.8) / 0.5, 0, 1)),
         flick=tl)
    hud_day(im, 7, tl, 1.0)
    return im


def s_mirror(im, tl, t, f):
    push = 1.0 + 0.20 * sk.ease(min(1, tl / 8.95))
    im = plate("p6-mirror", zoom=push, oy=-0.02 * tl).convert("RGBA")
    # আয়নার কাচের প্রতিফলন (হালকা নীল শিট + ঝাপসা প্রতিবিম্ব)
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dg = ImageDraw.Draw(gl)
    for i in range(124):
        u2 = i / 124.0
        dg.line([(352, 648 + i * 7), (728, 648 + i * 7)],
                fill=(22 + int(26 * u2), 38 + int(34 * u2), 58 + int(40 * u2), 96))
    dg.line([(392, 660), (430, 1460)], fill=(150, 190, 230, 46), width=26)
    dg.line([(690, 660), (668, 1460)], fill=(120, 160, 200, 30), width=14)
    im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(11)))
    fig(im, SAM, 540, 1660, 1.06, alpha=0.22, rim=None, shade=0.75, shadow=False,
        ll_u=5, ll_f=-5, rl_u=-5, rl_f=4, la_u=26, la_f=-18, ra_u=22, ra_f=-14,
        lean=4, head=-6, turn=0.1, eyes=1.0, mouth=0.0, mood=0.0)
    # স্যাম আয়নার সামনে
    breath = math.sin(t * 1.6) * 2
    fig(im, SAM, 540, 1660, 1.06, rim=(150, 210, 235),
        ll_u=5, ll_f=-5, rl_u=-5, rl_f=4,
        la_u=8 + breath * 0.4 + 52 * max(0.0, (tl - 3.35) / 0.9),
        la_f=14 - 134 * max(0.0, min(1.0, (tl - 3.35) / 0.9)) ,
        ra_u=-8 - breath * 0.4 - 50 * max(0.0, (tl - 3.35) / 0.9),
        ra_f=14 - 132 * max(0.0, min(1.0, (tl - 3.35) / 0.9)),
        lean=4, head=-6 + 2 * math.sin(t * 0.9), turn=0.1,
        eyes=eyes_for(t, 5.5), mouth=0.0, mood=0.0)
    # চোখ কালো হয়ে যায় (২৭.৬ s থেকে)
    if tl > 3.35:
        u = float(np.clip((tl - 3.35) / 0.9, 0, 1))
        hx, hy = 540, 1660 - 484 * 1.06 + 96
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for sx in (-1, 1):
            r = 15 * (1 + u)
            d.ellipse([hx + sx * 20 - r, hy - r * 1.25, hx + sx * 20 + r, hy + r * 1.25],
                      fill=(4, 2, 4, int(255 * u)))
        im.alpha_composite(lay)
    hud_day(im, 15, tl, float(np.clip(tl / 0.5, 0, 1)))
    # টিক দ্রুত হলে কাঁপুনি
    tr = 1.5 + 3.0 * float(np.clip((tl - 5.0) / 3.0, 0, 1))
    im = dust(im, t, 50, 21)
    return shake(im, tr, seed=f)


def s_mother(im, tl, t, f):
    im = plate("p7-bedroom", zoom=1.05 + 0.16 * sk.ease(min(1, tl / 5.3))).convert("RGBA")
    # স্যাম হাঁটু গেড়ে, রিসিভার কানে
    fig(im, SAM, 470, 1600, 1.0, rim=(150, 205, 240),
        ll_u=56, ll_f=-98, rl_u=-30, rl_f=-48,
        la_u=70, la_f=26, ra_u=14, ra_f=-148,
        lean=18, head=-10, turn=0.5,
        eyes=1.0 if tl < 2.6 else eyes_for(t, 6.6),
        mouth=0.0, mood=-0.4, brow=-0.4)
    # চিৎকার করা মুখ — ফোন থেকে বেরোচ্ছে
    if tl > 1.0:
        n = int(6 + 10 * min(1, (tl - 1.0) / 3.0))
        for i in range(n):
            u = ((tl * 0.35 + i * 0.13) % 1.0)
            r = 40 + 190 * u
            a = 0.5 * (1 - u)
            ghost_face(im, 770 - 90 * u, 1010 - 250 * u, r, a * 1.9, 0.95 - 0.3 * u, i)
    hud_timer(im, int(60 - 60 * min(1, tl / 5.3)), tl, 1.0)
    # বয়স বাড়া: চুল সাদা, কুঁজো
    if tl > 2.8:
        u = float(np.clip((tl - 2.8) / 1.6, 0, 1))
        hx, hy = 470, 1600 - 484 * 1.0 + 92
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.arc([hx - 66, hy - 74, hx + 66, hy + 26], 190, 350, fill=(226, 230, 240, int(240 * u)),
              width=int(10 + 6 * u))
        d.arc([hx - 66, hy - 74, hx + 66, hy + 26], 190, 350, fill=(255, 255, 255, int(120 * u)),
              width=4)
        im.alpha_composite(lay)
        if u > 0.6:
            neon(im, "−১০ বছর", 300, 60, (255, 90, 70), (u - 0.6) * 2.5, flick=tl)
    im = shake(im, 3.0 if tl > 2.6 else 1.2, seed=f)
    return im


def s_shadows(im, tl, t, f):
    dark = 0.0 if tl < 1.6 else min(1.0, (tl - 1.6) / 0.6)
    im = plate("p8-shadows", zoom=1.0 + 0.10 * tl, dim=1.0 - 0.55 * dark).convert("RGBA")
    if tl < 1.9:
        u = tl / 1.9
        fig(im, SAM, 240 + 620 * u, 1620, 1.02, rim=(160, 200, 240),
            ll_u=30 * math.sin(t * 9), ll_f=-40 - 20 * math.sin(t * 9),
            rl_u=-30 * math.sin(t * 9), rl_f=-30 + 20 * math.sin(t * 9),
            la_u=40, la_f=-30, ra_u=44, ra_f=-26, lean=8, turn=0.6,
            eyes=1.0, mouth=0.0, mood=-0.2, bob=-3 * abs(math.sin(t * 4.5)))
    else:
        fig(im, SAM, 860, 1620, 1.02, rim=(255, 120, 120),
            ll_u=22, ll_f=-20, rl_u=-20, rl_f=-6,
            la_u=64 + 8 * math.sin(t * 3), la_f=-66, ra_u=58, ra_f=-60,
            lean=-14, head=10, turn=-0.4,
            eyes=eyes_for(t, 7.7), mouth=0.35, mood=-0.8, brow=-0.8)
    if dark > 0.3:
        r = np.random.default_rng(31)
        for i in range(14):
            x = 90 + i * 68
            sc = 0.85 + 0.3 * ((i * 37) % 7) / 7.0
            fig(im, SHADOW, x, 1500 + 40 * (i % 3), sc, alpha=0.85 * dark,
                shade=1.0, rim=(180, 40, 46), rim_amt=0.35, shadow=False,
                ll_u=4, ll_f=-4, rl_u=-4, rl_f=3,
                la_u=26 + 5 * math.sin(t * 2 + i), la_f=-150,
                ra_u=-22, ra_f=-146, lean=2, head=0, turn=0.1, face=False)
        if tl > 3.4:
            text_block(im, "“আমাদের শান্তি দে…", 780, 44, (255, 120, 110), 600, outline=5,
                       alpha=float(np.clip((tl - 3.4) / 0.8, 0, 1)))
            text_block(im, "নয়তো নিচে আয়!”", 840, 44, (255, 120, 110), 600, outline=5,
                       alpha=float(np.clip((tl - 4.2) / 0.8, 0, 1)))
    im = shake(im, 2.5 if tl > 3.0 else 0.8, seed=f)
    return im


def s_hammer(im, tl, t, f):
    im = plate("p9-garage", zoom=1.0 + 0.12 * tl).convert("RGBA")
    # ফোন বেঞ্চে
    phone_icon(im, 540, 1330, 0.62, glow=0.5 + 0.2 * math.sin(t * 4), t=t)
    swing = math.sin(tl * 6.0)
    hit1 = 0.70
    # স্যাম ডানে দাঁড়িয়ে হাতুড়ি
    fig(im, SAM, 700, 1620, 1.05, rim=(255, 170, 130),
        ll_u=14, ll_f=-10, rl_u=-14, rl_f=-6,
        la_u=44, la_f=-26, ra_u=166 - 116 * (0.5 + 0.5 * swing), ra_f=-14,
        lean=10 if tl < hit1 else 16, head=6, turn=-0.5,
        eyes=eyes_for(t, 8.8), mouth=0.55, mood=-0.8, brow=0.9)
    # হাতুড়ি
    hx = 700 - 60 + 40 * math.sin(tl * 6.0)
    hy = 1080 + 90 * math.cos(tl * 6.0)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.line([(700 + 50, 1180), (hx, hy)], fill=(120, 96, 70, 255), width=16)
    d.rounded_rectangle([hx - 46, hy - 34, hx + 46, hy + 34], radius=8,
                        fill=(96, 100, 110, 255), outline=(28, 30, 34, 255), width=5)
    im.alpha_composite(lay)
    # আঘাতের ইমপ্যাক্ট
    for at in (0.62, 1.05, 1.52):
        if 0 <= tl - at < 0.14:
            im = flash(im, 0.5 * (1 - (tl - at) / 0.14))
    # হাত ভাঙা — ধীর গতির ইমপ্যাক্ট (৪৯.৬ s)
    if tl > 2.86:
        u = float(np.clip((tl - 2.86) / 0.55, 0, 1))
        im = flash(im, max(0.0, 0.9 * (1 - u * 2.2)))
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        bx, by = 700 + 30, 1215
        d.line([(bx, by - 120), (bx + 40, by - 40)], fill=(238, 242, 250, 255), width=18)
        d.line([(bx + 40, by - 40), (bx + 74, by + 20)], fill=(238, 242, 250, 255), width=18)
        d.ellipse([bx + 56, by + 4, bx + 96, by + 40], fill=(238, 242, 250, 255))
        d.ellipse([bx + 30, by - 52, bx + 58, by - 24], fill=(255, 70, 60, 200))
        im.alpha_composite(lay)
        if u > 0.5:
            neon(im, "সে ফোনটা ভাঙতে পারে না", 420, 44, (255, 110, 90), (u - 0.5) * 2, flick=tl)
    im = shake(im, 7.0 if tl > 2.86 else 2.0, seed=f)
    return im


def s_midnight(im, tl, t, f):
    im = plate("p10-midnight", zoom=1.02 + 0.14 * sk.ease(min(1, tl / 10.8))).convert("RGBA")
    ring = 0.5 + 0.5 * math.sin(tl * 12.0)
    jitter = 3 * math.sin(tl * 40) if tl < 4.0 else 0
    if tl < 3.1:
        phone_icon(im, 540 + jitter, 1300, 0.7 + 0.03 * ring, glow=0.5 + 0.6 * ring, t=tl)
    # আগত কল কার্ড
    if 0.8 < tl < 4.2:
        a = float(np.clip((tl - 0.8) / 0.3, 0, 1)) * float(np.clip((4.2 - tl) / 0.3, 0, 1))
        lay = Image.new("RGBA", (W, 300), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rounded_rectangle([70, 300, W - 70, 520], radius=24, fill=(14, 6, 8, 210),
                            outline=(255, 60, 60, 230), width=4)
        B.draw(lay, (W / 2, 350), "INCOMING CALL", 40, (255, 90, 90), 700, anchor="ma")
        B.draw(lay, (W / 2, 450), "“YOU” (স্যাম)", 66, (255, 255, 255), 700, anchor="ma")
        lay.putalpha(lay.split()[-1].point(lambda v: int(v * a)))
        im.alpha_composite(lay, (0, 0))
    # রক্ত
    if tl > 3.1:
        lvl = float(np.clip((tl - 3.1) / 3.2, 0, 1))
        im = blood_floor(im, t, lvl)
        if tl > 4.2:
            sink = float(np.clip((tl - 4.2) / 4.0, 0, 1))
            # ডুবে যাওয়া + তার ধরে ঝুলে থাকা
            gy = 1600 + 340 * sink
            fig(im, SAM, 540, int(gy), 1.0 - 0.10 * sink, rim=(255, 90, 90),
                ll_u=10 + 14 * sink, ll_f=-24, rl_u=-12, rl_f=-18,
                la_u=172, la_f=-8, ra_u=-172, ra_f=8,
                lean=-14, head=18, turn=0.15,
                eyes=eyes_for(t, 9.9), mouth=0.75, mood=-0.9, brow=-0.9)
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            d.line([(540, 200), (540, 1240)], fill=(20, 18, 22, 255), width=8)
            d.line([(540, 200), (540, 1240)], fill=(70, 66, 74, 255), width=3)
            im.alpha_composite(lay)
    if tl >= 3.1:
        phone_icon(im, 540 + jitter, 1130, 0.78 + 0.03 * ring, glow=0.6 + 0.5 * ring, t=tl)
    im = shake(im, 3.0 if tl > 4.2 else 1.0, seed=f)
    return im


def s_rewind(im, tl, t, f):
    # নিজের গলা — ক্লোজ-আপ
    if tl < 3.4:
        im = plate("p11-void", zoom=1.0 + 0.06 * tl).convert("RGBA")
        hx, hy, sc = 540, 700, 2.05
        fig(im, SAM, hx, int(hy + 484 * sc * 0.62), sc, rim=(190, 60, 60), rim_amt=0.3,
            ll_u=4, ll_f=-4, rl_u=-4, rl_f=3, la_u=10, la_f=-8, ra_u=8, ra_f=-6,
            lean=0, head=0, turn=0.0, eyes=eyes_for(t, 10.4),
            mouth=min(1.0, mouth_at(t) * 1.4), mood=-0.3, brow=-0.4)
        neon(im, "“স্যাম… তুই এখনো বুঝিসনি”", 1330, 42, (255, 90, 90), 1.0, flick=tl)
    elif tl < 6.3:
        # রিওয়াইন্ড ফ্ল্যাশব্যাক — ডে ওয়ান, পাথর
        u = (tl - 3.4) / 2.9
        im = plate("p2-dig", zoom=1.25 - 0.25 * u).convert("RGBA")
        fig(im, SAM, 540, 1580, 1.0, rim=(200, 220, 255),
            ll_u=44, ll_f=-60, rl_u=-10, rl_f=8, la_u=140, la_f=-40, ra_u=120, ra_f=-30,
            lean=22, head=16, turn=0.2, eyes=1.0, mouth=0.6, mood=0.4)
        if tl > 5.0:
            v = float(np.clip((tl - 5.0) / 0.35, 0, 1))
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            by = -300 + 1150 * v
            d.polygon([(300, by), (780, by - 60), (820, by + 260), (340, by + 300)],
                      fill=(46, 48, 56, 255), outline=(20, 22, 28, 255))
            im.alpha_composite(lay)
            if v > 0.94:
                im = flash(im, 0.88)
        im = glitch(im, seed=f, amt=0.55 + 0.35 * math.sin(t * 9))
        im = scanlines(im, 0.16)
    else:
        im = plate("p11-void", zoom=1.0).convert("RGBA")
        neon(im, "ডে ওয়ানেই সে মৃত ছিল", 700, 56, (255, 70, 70), 1.0, flick=tl)
        im = glitch(im, seed=f, amt=0.3 * (1 - (tl - 6.3) / 1.85))
    return im


_CROWD = {}


def _crowd_layer(k):
    """ভিড়ের স্তর একবার এঁকে ক্যাশ — প্রতি ফ্রেমে ১৩৫ ফিগার আঁকা অসম্ভব ধীর।"""
    if k in _CROWD:
        return _CROWD[k]
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    r = np.random.default_rng(77)
    for row in range(9):
        for i in range(15):
            x = 30 + i * 76 + r.uniform(-16, 16)
            y = 1500 + row * 46
            sc = 0.16 + 0.02 * row
            sk.shadow(lay, x, y + 6, w=40, h=10, a=40)
            f, m, feet = sk.figure(sk.pose(
                x=x, ll_u=6, ll_f=-6, rl_u=-6, rl_f=4,
                la_u=24 + 6 * math.sin(k + i * 0.8 + row), la_f=-148,
                ra_u=-20, ra_f=-144,
                lean=0, head=0, turn=0.1), SHADOW, ground=int(y), scale=sc, face=False,
                alpha=0.55)
            sk.rim_light(f, m, col=(255, 80, 80), d=(4, -5), blur=1.2, amt=0.25)
            lay.alpha_composite(f)
    _CROWD[k] = lay
    return lay


def s_pit(im, tl, t, f):
    im = plate("p11-void", zoom=1.15 - 0.20 * sk.ease(min(1, tl / 5.6))).convert("RGBA")
    k = int(t * 1.6) % 8
    im.alpha_composite(_crowd_layer(k))
    sink = float(np.clip(tl / 4.0, 0, 1))
    fig(im, SAM, 540, int(1520 + 240 * sink), 0.85 - 0.25 * sink, rim=(255, 80, 80),
        ll_u=26, ll_f=-46, rl_u=-22, rl_f=-34,
        la_u=138 + 12 * math.sin(t * 3), la_f=-34,
        ra_u=-134 - 12 * math.cos(t * 3), ra_f=30,
        lean=-10, head=20, turn=0.1, eyes=0.0 if tl > 3.6 else 1.0,
        mouth=0.8, mood=-1.0, brow=-1.0)
    im = dust(im, t, 60, 41, col=(255, 120, 110), alpha=45)
    return im


def s_endcard(im, tl, t, f):
    im = Image.new("RGBA", (W, H), (6, 5, 8, 255))
    d = ImageDraw.Draw(im)
    for i in range(H):                                   # হালকা নিচের লাল গ্লো
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(6 + 26 * u ** 3), int(5 + 4 * u ** 3),
                                      int(8 + 10 * u ** 3), 255))
    ring = 0.5 + 0.5 * math.sin(tl * 11.0)
    phone_icon(im, 540, 330, 0.85, glow=0.5 + 0.4 * ring, t=tl)
    opts = [("[ 1 ]", "মা / বাবা", 700, (255, 90, 90)),
            ("[ 2 ]", "হারিয়ে যাওয়া ভালোবাসা", 960, (255, 150, 90)),
            ("[ 3 ]", "কোনদিন এই ফোন ছুঁব না!", 1220, (255, 70, 70))]
    for i, (num, txt, y, col) in enumerate(opts):
        a = float(np.clip((tl - 0.35 - i * 0.25) / 0.3, 0, 1))
        blink = 0.75 + 0.25 * math.sin(tl * 4 + i * 1.7)
        text_block(im, num, y, 52, col, 700, outline=4, alpha=a * blink)
        text_block(im, txt, y + 74, 42, (240, 244, 252), 600, outline=5, alpha=a)
        d.line([(110, y + 148), (W - 110, y + 148)], fill=(44, 32, 36, 255), width=2)
    neon(im, "তুমি কোনটা নেবে?", 1430, 50, (255, 70, 70), 1.0 if tl > 1.4 else 0.6, flick=tl)
    return im


def frame(t, f=None):
    f = int(round(t * FPS)) if f is None else f
    name, a, b = "endcard", 0.0, 1.0
    for n, s, e in SHOTS:
        if s <= t < e:
            name, a, b = n, s, e
    tl = t - a
    im = {"hook": s_hook, "dig": s_dig, "cash": s_cash, "chalk": s_chalk, "police": s_police,
          "mirror": s_mirror, "mother": s_mother, "shadows": s_shadows, "hammer": s_hammer,
          "midnight": s_midnight, "rewind": s_rewind, "pit": s_pit,
          "endcard": s_endcard}[name](Image.new("RGBA", (W, H), (0, 0, 0, 255)), tl, t, f)
    cold = {"mirror": 0.95, "mother": 0.9, "shadows": 0.85, "hammer": 0.7, "midnight": 0.75,
            "rewind": 0.8, "pit": 0.9, "endcard": 0.6}.get(name, 0.5)
    im = sk.grain(im.convert("RGB"), seed=f, amount=4.0)
    im = sk.vignette(im, 0.46).convert("RGBA")
    subtitle(im, t)
    return im.convert("RGB")


# ---------------------------------------------------------------- রেন্ডার
def render_seg(name, t0, t1, out):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    f0, f1 = int(round(t0 * FPS)), int(round(t1 * FPS))
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p", "-g", "48", out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(f0, f1):
        pr.stdin.write(frame(f / FPS, f).tobytes())
    pr.stdin.close()
    pr.wait()
    return out


def main():
    os.makedirs(os.path.join(BUILD, "ifone"), exist_ok=True)
    mode = sys.argv[1] if len(sys.argv) > 1 else "sheet"
    if mode == "sheet":
        ts = [0.4, 1.2, 2.2, 4.5, 9.0, 12.5, 16.0, 19.5, 22.5, 27.0, 31.5, 35.0,
              37.0, 40.5, 44.0, 47.4, 50.2, 53.0, 58.0, 63.5, 69.0, 72.7, 78.0, 85.0]
        cols, th = 4, 270
        ch = int(th * 16 / 9)
        rows = (len(ts) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * th, rows * ch), (0, 0, 0))
        for i, tt_ in enumerate(ts):
            sheet.paste(frame(tt_).resize((th, ch)), ((i % cols) * th, (i // cols) * ch))
        sheet.save(os.path.join(BUILD, "ifone-check.png"))
        print("sheet ok")
    elif mode == "seg":
        i0, i1 = int(sys.argv[2]), int(sys.argv[3])
        names = [s[0] for s in SHOTS]
        for k in range(i0, i1):
            n, a, b = SHOTS[k]
            out = os.path.join(BUILD, "ifone", "seg-%02d-%s.mp4" % (k, n))
            render_seg(n, a, b, out)
            print("done", out)


if __name__ == "__main__":
    main()
