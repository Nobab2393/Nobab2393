"""art — 2D সিনেমাটিক ইলাস্ট্রেটেড ব্যাকগ্রাউন্ড (পেইন্ট করা প্লেট, পরত-পরত)।

স্টিক ফিগার থাকে সরল — সিনেমা আসে এই প্লেট থেকে: ইলাস্ট্রেটেড আকাশ/শহর/ঘর,
আবহ (কুয়াশা, বৃষ্টি, আলোর রশ্মি), গভীরতা (ফোরগ্রাউন্ড ব্লার) আর পেইন্ট-টেক্সচার।

    import art
    layers, fore = art.office_night(t=0.0)     # [(img, parallax)] , [(img, parallax)]
"""

import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sk  # noqa: E402

W, H, PAD = sk.W, sk.H, sk.PAD
CW, CH = W + PAD * 2, H + PAD * 2


# ---------------------------------------------------------------- টেক্সচার
def _fbm(h, w, octaves=5, seed=0, base=64):
    rnd = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        gh = max(2, int(h / (base / (2 ** o))) + 2)
        gw = max(2, int(w / (base / (2 ** o))) + 2)
        g = rnd.random((gh, gw)).astype(np.float32)
        gi = Image.fromarray((g * 255).astype(np.uint8), "L").resize((w, h), Image.BICUBIC)
        out += np.asarray(gi, np.float32) / 255.0 * amp
        tot += amp
        amp *= 0.55
    return out / tot


def paint(im, amount=0.055, seed=1, strokes=True):
    """ক্যানভাস-দানা + ব্রাশের টান — ইলাস্ট্রেশনের অনুভূতি।

    আলফা অটুট থাকে (পারদর্শী পরত কালো হয়ে ঢেকে দেবে না)।"""
    a = np.asarray(im.convert("RGBA"), np.float32)
    rgb, al = a[..., :3], a[..., 3:]
    n = _fbm(im.height, im.width, 5, seed) - 0.5
    rgb = rgb * (1.0 + n[..., None] * amount * 2.0)
    if strokes:
        sm = _fbm(im.height // 6, im.width, 3, seed + 7)
        sm = np.asarray(Image.fromarray((np.clip(sm, 0, 1) * 255).astype(np.uint8), "L")
                        .resize((im.width, im.height), Image.BICUBIC), np.float32) / 255.0
        rgb = rgb + (sm[..., None] - 0.5) * 6.0
    out = np.concatenate([np.clip(rgb, 0, 255), al], axis=2)
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def haze(im, col, a=0.25, top=0.0, bot=1.0):
    """আবহ-পার্সপেক্টিভ: দূরের পরতের ওপর কুয়াশার রঙ।"""
    lay = Image.new("RGBA", im.size, tuple(col) + (0,))
    d = ImageDraw.Draw(lay)
    h = im.height
    for i in range(h):
        u = i / h
        if u < top * 0.999 or u > bot:
            continue
        k = a * (1.0 - 0.55 * abs((u - (top + bot) / 2) / max(0.001, (bot - top))))
        d.line([(0, i), (im.width, i)], fill=tuple(col) + (int(255 * k),))
    return Image.alpha_composite(im.convert("RGBA"), lay)


def glow(im, x, y, r, col, k=0.45, power=2.2, ry=None):
    """যোগ-আলো (additive): আলফা নাড়াচাড়া না করে পিক্সেলেই আলো যোগ।

    আলফা-মিশ্রণে খুব কম আলফায় চ্যানেল-ভেদে রঙ ফুটে যায় (রংধনু বলয়),
    তাই আলো সবসময় যোগ করা হয়।"""
    a = np.asarray(im.convert("RGBA"), np.float32)
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    rx = max(1.0, r)
    ry = max(1.0, ry if ry else r)
    d = np.sqrt(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2)
    fall = np.clip(1.0 - d, 0.0, 1.0) ** power
    a[..., :3] = np.clip(a[..., :3] + fall[..., None] * np.array(col, np.float32) * k,
                         0, 255)
    return Image.fromarray(a.astype(np.uint8), "RGBA")


def halo(im, x, y, r, col, a=70, blur=None):
    """গোল আলোর আভা (যোগ-আলো)।"""
    return glow(im, x, y, r, col, k=a / 255.0 * 1.15, power=2.4)


def shaft(im, pts, col, a=18, blur=26):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).polygon(pts, fill=tuple(col) + (a,))
    return Image.alpha_composite(im.convert("RGBA"), lay.filter(ImageFilter.GaussianBlur(blur)))


def sky(im, top, bottom, seed=0):
    d = ImageDraw.Draw(im)
    h = im.height
    for i in range(h):
        u = i / h
        d.line([(0, i), (im.width, i)],
               fill=(int(top[0] + (bottom[0] - top[0]) * u),
                     int(top[1] + (bottom[1] - top[1]) * u),
                     int(top[2] + (bottom[2] - top[2]) * u), 255))
    # মেঘ/ধোঁয়ার ফালি
    cl = Image.new("RGBA", im.size, (0, 0, 0, 0))
    n = _fbm(im.height, im.width, 4, seed + 3, base=180)
    arr = np.zeros((im.height, im.width, 4), np.uint8)
    arr[..., :3] = np.array([70, 92, 118], np.uint8)
    arr[..., 3] = np.clip((n - 0.45) * 3.2, 0, 1) * 90
    cl = Image.fromarray(arr, "RGBA").filter(ImageFilter.GaussianBlur(18))
    return Image.alpha_composite(im.convert("RGBA"), cl)


def buildings(d, x0, x1, base_y, rnd, col, win_col, wmin=70, wmax=150, hmin=180,
              hmax=560, wins=True, density=2600):
    x = x0
    while x < x1:
        bw = int(rnd.integers(wmin, wmax))
        bh = int(rnd.integers(hmin, hmax))
        top = base_y - bh
        d.rectangle([x, top, x + bw, base_y], fill=col + (255,))
        if wins:
            for wy in range(top + 18, base_y - 16, 34):
                for wx in range(x + 12, x + bw - 14, 30):
                    if rnd.random() < 0.42:
                        lit = rnd.random()
                        c = win_col if lit < 0.75 else (210, 170, 120)
                        d.rectangle([wx, wy, wx + 12, wy + 16],
                                    fill=c + (int(120 + 90 * rnd.random()),))
        # ছাদে ট্যাংক/অ্যান্টেনা
        if rnd.random() < 0.4:
            d.rectangle([x + bw * 0.3, top - 18, x + bw * 0.55, top], fill=col + (255,))
        x += bw + int(rnd.integers(4, 16))


# ---------------------------------------------------------------- অঙ্কন-সহায়ক
def vgrad_box(im, box, top, bottom, a=255):
    """বাক্সের ভেতরে উল্লম্ব গ্রেডিয়েন্ট (ফ্ল্যাট নয়, ইলাস্ট্রেশন)।"""
    x0, y0, x1, y1 = [int(v) for v in box]
    w, h = max(1, x1 - x0), max(1, y1 - y0)
    u = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    arr = np.zeros((h, w, 4), np.uint8)
    for i in range(3):
        arr[..., i] = np.clip(top[i] + (bottom[i] - top[i]) * u, 0, 255).astype(np.uint8)
    arr[..., 3] = a
    im.alpha_composite(Image.fromarray(arr, "RGBA"), (x0, y0))


def ink(im, mask, col=(8, 10, 14), w=3, a=170):
    """শেপের কিনারায় কালি-রেখা — 2D ইলাস্ট্রেশনের প্রাণ।"""
    m = np.asarray(mask, np.int16)
    ed = np.zeros_like(m)
    ed[1:-1, 1:-1] = np.clip(
        np.abs(m[2:, 1:-1] - m[:-2, 1:-1]) + np.abs(m[1:-1, 2:] - m[1:-1, :-2]), 0, 255)
    e = Image.fromarray(ed.astype(np.uint8), "L")
    e = e.filter(ImageFilter.MaxFilter(w if w % 2 else w + 1)).filter(
        ImageFilter.GaussianBlur(0.6)).point(lambda v: int(v * a / 255))
    lay = Image.new("RGBA", im.size, tuple(col) + (255,))
    lay.putalpha(e)
    return Image.alpha_composite(im.convert("RGBA"), lay)


def light_pool(im, box, col, a=60, blur=90):
    """মেঝে/টেবিলে আলোর ছোপ (উপবৃত্তাকার যোগ-আলো)।"""
    x0, y0, x1, y1 = box
    return glow(im, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, col,
                k=a / 255.0 * 1.25, power=2.0, ry=(y1 - y0) / 2)


def city_rows(im, base_y, rows, seed=0):
    """শহরের ৩ সারি — দূরের সারি বেশি কুয়াশায়, কাছেরটা গাঢ়।"""
    rnd = np.random.default_rng(seed)
    out = im.convert("RGBA")
    for i, (dy, col, haze_a, wmin, wmax, hmin, hmax, lit) in enumerate(rows):
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        buildings(d, -60, CW, base_y + dy, rnd, col, (196, 188, 140),
                  wmin=wmin, wmax=wmax, hmin=hmin, hmax=hmax, density=2400)
        lay = haze(lay, (34, 52, 76), haze_a, 0.0, 0.75)
        lay = lay.filter(ImageFilter.GaussianBlur(0.6 + 1.6 * i))
        out = Image.alpha_composite(out, lay)
    return out


# ---------------------------------------------------------------- দৃশ্য: রাতের অফিস
def office_night(t=0.0):
    """রাতের অফিস — পেছনে শহর, মাঝে জানালা/ব্লাইন্ড, সামনে ডেস্ক, চরিত্র মাঝ-মাঠে।"""
    # ---------------------------------------------------------- FAR: আকাশ + শহর
    far = sky(Image.new("RGB", (CW, CH), (10, 14, 22)), (16, 27, 46), (6, 9, 15), 3)
    far = city_rows(far, PAD + 1080, [
        (-60, (22, 33, 50), 0.62, 46, 96, 300, 660, True),
        (0, (18, 27, 42), 0.46, 64, 130, 220, 560, True),
        (50, (13, 19, 30), 0.28, 84, 170, 160, 430, True),
    ], seed=31)
    far = halo(far, PAD + 690, PAD + 260, 430, (108, 152, 200), 22)
    far = haze(far, (26, 44, 68), 0.30, 0.0, 0.62)
    far = paint(far.convert("RGBA"), 0.06, 1)

    # ---------------------------------------------------------- MID: দেওয়াল + জানালা
    wx0, wy0, wx1, wy1 = PAD + 120, PAD + 240, PAD + 780, PAD + 1250
    sill = PAD + 1278
    mid = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    md = ImageDraw.Draw(mid)

    # দেওয়াল — জানালার চারপাশে (গ্রেডিয়েন্ট, ফ্ল্যাট নয়)
    for box in [(0, 0, wx0 - 10, CH), (wx1 + 10, 0, CW, CH),
                (0, 0, CW, wy0 - 10)]:
        vgrad_box(mid, box, (44, 52, 64), (24, 29, 37))
    vgrad_box(mid, (0, sill, CW, CH), (36, 42, 53), (24, 29, 37))
    # প্লাস্টার-দানা + হালকা আঁচড়
    wall_mask = mid.getchannel("A")
    mid = paint(mid, 0.085, 21)
    md = ImageDraw.Draw(mid)
    # কার্নিস + স্কার্টিং
    md.rectangle([0, sill, CW, sill + 16], fill=(40, 47, 58, 255))
    md.rectangle([0, sill + 16, CW, sill + 26], fill=(18, 22, 29, 255))

    # জানালার কাচ — শহরের ওপর নীল আভা
    glass = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glass)
    gd.rectangle([wx0, wy0, wx1, wy1], fill=(44, 84, 122, 40))
    # কাচে শহরের আলোর ঝিলিক (উপর থেকে নিচে হালকা)
    for i in range(28):
        u = i / 28
        gd.line([(wx0, wy0 + (wy1 - wy0) * u), (wx1, wy0 + (wy1 - wy0) * u)],
                fill=(96, 142, 182, int(9 + 10 * (1 - u))))
    mid = Image.alpha_composite(mid, glass)

    # জানালার ফ্রেম (মোটা, কাঠ/ধাতু)
    fr = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fr)
    fcol = (44, 52, 62, 255)
    fd.rectangle([wx0 - 22, wy0 - 22, wx1 + 22, wy0], fill=fcol)
    fd.rectangle([wx0 - 22, wy1, wx1 + 22, wy1 + 22], fill=fcol)
    fd.rectangle([wx0 - 22, wy0 - 22, wx0, wy1 + 22], fill=fcol)
    fd.rectangle([wx1, wy0 - 22, wx1 + 22, wy1 + 22], fill=fcol)
    fhi = (72, 84, 98, 255)
    fd.line([(wx0 - 22, wy0 - 12), (wx1 + 22, wy0 - 12)], fill=fhi, width=3)
    fd.line([(wx0 - 12, wy0 - 22), (wx0 - 12, wy1 + 22)], fill=fhi, width=3)
    # সিল
    fd.rectangle([wx0 - 64, wy1 + 22, wx1 + 64, wy1 + 44], fill=(50, 58, 70, 255))
    fd.rectangle([wx0 - 64, wy1 + 44, wx1 + 64, wy1 + 52], fill=(24, 29, 37, 255))

    # ব্লাইন্ড — জানালার ওপরের ৪২%, বাঁকা পর্দার মতো
    blinds = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blinds)
    bh = int((wy1 - wy0) * 0.42)
    y = 0
    while y < bh:
        k = y / bh
        bd.rectangle([wx0, wy0 + y, wx1, wy0 + y + 20],
                     fill=(int(20 - 6 * k), int(26 - 7 * k), int(34 - 8 * k), 244))
        bd.line([(wx0, wy0 + y + 21), (wx1, wy0 + y + 21)],
                fill=(96, 120, 146, int(70 - 26 * k)), width=2)
        y += 33
    # ব্লাইন্ডের নিচের ছায়া
    bd.rectangle([wx0, wy0 + bh, wx1, wy0 + bh + 40], fill=(8, 11, 16, 110))
    mid = Image.alpha_composite(mid, blinds)
    mid = Image.alpha_composite(mid, fr)
    md = ImageDraw.Draw(mid)

    # মুলিওন + কাচের ফোঁটা
    md.rectangle([(wx0 + wx1) / 2 - 7, wy0, (wx0 + wx1) / 2 + 7, wy1], fill=fcol)
    md.rectangle([wx0, wy0 + bh - 5, wx1, wy0 + bh + 9], fill=fcol)
    rnd2 = np.random.default_rng(77)
    drops = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    dd = ImageDraw.Draw(drops)
    for i in range(90):
        x = rnd2.uniform(wx0 + 12, wx1 - 12)
        yv = rnd2.uniform(wy0 + 12, wy1 - 12)
        r = rnd2.uniform(1.6, 4.6)
        dd.ellipse([x - r, yv - r * 1.3, x + r, yv + r], fill=(168, 202, 226, 30))
    drops = drops.filter(ImageFilter.GaussianBlur(0.8))
    mid = Image.alpha_composite(mid, drops)

    # ---------------------------------------------------------- দেওয়ালের জিনিস
    props = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    pd = ImageDraw.Draw(props)
    # ছবির ফ্রেম (ডান দেওয়াল) — ভেতরে পাহাড়-সূর্যের আঁকা
    px0, py0, px1, py1 = wx1 + 60, PAD + 300, wx1 + 250, PAD + 520
    pd.rectangle([px0 - 14, py0 - 14, px1 + 14, py1 + 14], fill=(48, 44, 38, 255))
    pd.rectangle([px0 - 14, py0 - 14, px1 + 14, py0 - 8], fill=(70, 64, 54, 255))
    vgrad_box(props, (px0, py0, px1, py1), (58, 62, 78), (26, 30, 40))
    pd = ImageDraw.Draw(props)
    pd.ellipse([px1 - 62, py0 + 26, px1 - 26, py0 + 62], fill=(206, 188, 142, 210))
    pd.polygon([(px0, py1), (px0 + 62, py0 + 96), (px0 + 116, py1)],
               fill=(30, 36, 46, 235))
    pd.polygon([(px0 + 62, py1), (px0 + 128, py0 + 122), (px1, py1)],
               fill=(22, 28, 36, 235))
    pd.rectangle([px0 - 14, py0 - 14, px1 + 14, py1 + 14],
                 outline=(28, 26, 24, 255), width=3)
    # ঘড়ি
    cxc, cyc, cr = wx1 + 150, PAD + 660, 56
    pd.ellipse([cxc - cr, cyc - cr, cxc + cr, cyc + cr], fill=(34, 38, 46, 255),
               outline=(64, 70, 82, 255), width=5)
    pd.ellipse([cxc - cr + 10, cyc - cr + 10, cxc + cr - 10, cyc + cr - 10],
               fill=(20, 24, 30, 255))
    for k in range(12):
        ang = math.radians(k * 30)
        r0, r1 = cr - 20, cr - 12
        pd.line([(cxc + r0 * math.sin(ang), cyc - r0 * math.cos(ang)),
                 (cxc + r1 * math.sin(ang), cyc - r1 * math.cos(ang))],
                fill=(120, 134, 152, 255), width=2)
    pd.line([(cxc, cyc), (cxc + 22 * math.sin(0.5), cyc - 22 * math.cos(0.5))],
            fill=(196, 206, 218, 255), width=4)
    pd.line([(cxc, cyc), (cxc + 34 * math.sin(2.6), cyc - 34 * math.cos(2.6))],
            fill=(150, 164, 180, 255), width=3)
    # শেলফ + বই
    pd.rectangle([wx1 + 40, PAD + 800, CW, PAD + 814], fill=(40, 34, 30, 255))
    bx = wx1 + 56
    for i, (bw, bh2, c) in enumerate([(16, 58, (86, 44, 40)), (13, 66, (40, 60, 76)),
                                      (18, 52, (56, 54, 40)), (12, 62, (70, 52, 70))]):
        pd.rectangle([bx, PAD + 800 - bh2, bx + bw, PAD + 800], fill=c + (255,))
        bx += bw + 5
    mid = Image.alpha_composite(mid, props)

    # টেবিল-ল্যাম্পের উষ্ণ আভা দেয়ালে
    mid = glow(mid, PAD + 150, PAD + 1252, 300, (255, 186, 116), 0.34, 2.0,
               ry=250)
    mid = glow(mid, PAD + 150, PAD + 1230, 120, (255, 208, 150), 0.30, 2.2)
    # জানালা থেকে আলোর রশ্মি (নরম)
    mid = shaft(mid, [(wx0 + 40, wy0), (wx0 + 380, wy0),
                      (wx0 + 720, CH), (wx0 - 220, CH)],
                (150, 196, 232), 15, 60)
    mid = paint(mid, 0.04, 2)

    # ---------------------------------------------------------- NEAR: মেঝে, টেবিল, চেয়ার
    near = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    floor_y = PAD + 1496
    vgrad_box(near, (0, floor_y, CW, CH), (36, 43, 55), (15, 18, 24))
    nd = ImageDraw.Draw(near)
    rnd3 = np.random.default_rng(9)
    for i in range(16):
        u = i / 15.0
        yb = floor_y + (CH - floor_y) * (u ** 1.7)
        c = 42 - 20 * u
        nd.line([(0, yb), (CW, yb)], fill=(int(c), int(c + 6), int(c + 14), 120),
                width=max(1, int(1 + 3 * u)))
    for i in range(9):
        xb = -PAD + (CW + PAD * 2) * (i / 8.0)
        nd.line([(PAD + W / 2 + (xb - PAD - W / 2) * 0.3, floor_y), (xb, CH)],
                fill=(22, 27, 35, 70), width=2)
    # জানালার আলো মেঝেতে — নরম, হালকা
    near = light_pool(near, [PAD + 40, floor_y - 90, PAD + 850, floor_y + 320],
                      (120, 166, 208), 62, 130)
    nd = ImageDraw.Draw(near)

    # বাঁ দিকে ছোট টেবিল — কাঠের তল, সামনের কিনারা, পা
    ttop, tfront = PAD + 1424, PAD + 1478
    nd.polygon([(-20, ttop), (420, ttop), (470, tfront), (-20, tfront)],
               fill=(48, 39, 31, 255))
    nd.line([(-20, ttop), (420, ttop)], fill=(104, 86, 64, 255), width=4)
    nd.polygon([(-20, tfront), (470, tfront), (470, tfront + 20), (-20, tfront + 20)],
               fill=(33, 27, 22, 255))
    for x in (34, 420):
        nd.rectangle([x, tfront + 20, x + 20, PAD + 1554], fill=(26, 21, 18, 255))
    # মগ
    nd.rounded_rectangle([318, ttop - 44, 372, ttop + 2], 9, fill=(58, 46, 36, 255))
    nd.rectangle([318, ttop - 44, 330, ttop + 2], fill=(84, 68, 52, 255))
    nd.arc([364, ttop - 34, 404, ttop - 4], -90, 90, fill=(58, 46, 36, 255), width=7)
    # বই
    nd.rectangle([392, ttop - 18, 450, ttop + 2], fill=(88, 60, 52, 255))
    nd.rectangle([398, ttop - 26, 444, ttop - 16], fill=(110, 78, 62, 255))
    # টেবিল-ল্যাম্প
    lx = 150
    nd.ellipse([lx - 48, ttop - 10, lx + 48, ttop + 6], fill=(34, 30, 26, 255))
    nd.rectangle([lx - 5, ttop - 112, lx + 5, ttop - 6], fill=(64, 58, 48, 255))
    nd.polygon([(lx - 26, ttop - 120), (lx + 26, ttop - 120),
                (lx + 60, ttop - 172), (lx - 60, ttop - 172)], fill=(64, 70, 60, 255))
    nd.polygon([(lx - 58, ttop - 176), (lx + 58, ttop - 176),
                (lx + 56, ttop - 184), (lx - 56, ttop - 184)], fill=(96, 104, 88, 255))
    # উষ্ণ আলো — ছোট, নরম ঝলক + টেবিলে আলোর ছোপ
    near = light_pool(near, [lx - 210, ttop - 90, lx + 210, ttop + 40],
                      (255, 196, 126), 120, 60)
    near = glow(near, lx, ttop + 6, 260, (255, 190, 120), 0.30, 2.0, ry=110)
    nd = ImageDraw.Draw(near)

    # ডান পাশে চেয়ার — ফ্রেমের ধারে
    cx = CW - 90
    nd.rounded_rectangle([cx - 120, PAD + 1360, cx + 140, PAD + 1440], 22,
                         fill=(30, 35, 43, 255))
    nd.line([(cx - 110, PAD + 1372), (cx + 130, PAD + 1372)],
            fill=(56, 64, 76, 255), width=3)
    nd.rectangle([cx - 92, PAD + 1440, cx - 70, PAD + 1570], fill=(25, 29, 36, 255))
    nd.rectangle([cx + 84, PAD + 1440, cx + 106, PAD + 1570], fill=(25, 29, 36, 255))
    near = paint(near, 0.05, 4)

    # ---------------------------------------------------------- FOREGROUND
    fore = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    fd2 = ImageDraw.Draw(fore)
    fd2.rectangle([0, PAD + 1740, CW, CH], fill=(7, 9, 13, 255))
    rnd4 = np.random.default_rng(19)
    for i in range(13):
        x = -70 + rnd4.uniform(0, 200)
        y = PAD + rnd4.uniform(620, 1120)
        r = rnd4.uniform(26, 54)
        fd2.ellipse([x - r, y - r * 0.45, x + r, y + r * 0.45],
                    fill=(7, 18, 15, 240))
    for i in range(8):
        x = CW + 40 - rnd4.uniform(0, 150)
        y = PAD + rnd4.uniform(120, 520)
        r = rnd4.uniform(30, 58)
        fd2.ellipse([x - r, y - r * 0.45, x + r, y + r * 0.45],
                    fill=(6, 14, 12, 235))
    fore = fore.filter(ImageFilter.GaussianBlur(11))

    return [(far, 0.22), (mid, 0.62), (near, 1.02)], [(fore, 1.35)], 1560


# ---------------------------------------------------------------- দৃশ্য: রাতের রাস্তা
def street_night(t=0.0):
    """ভেজা রাতের রাস্তা — পেছনে শহর, মাঝে দোকানের সারি + ল্যাম্প, সামনে রাস্তা।"""
    far = sky(Image.new("RGB", (CW, CH), (10, 12, 20)), (22, 30, 58), (7, 9, 16), 7)
    far = city_rows(far, PAD + 980, [
        (-120, (24, 30, 54), 0.66, 50, 104, 340, 720, True),
        (-40, (19, 25, 46), 0.48, 70, 140, 260, 600, True),
        (40, (14, 19, 34), 0.30, 96, 190, 180, 460, True),
    ], seed=44)
    far = halo(far, PAD + 830, PAD + 250, 330, (150, 168, 214), 30)
    far = haze(far, (30, 46, 74), 0.22, 0.0, 0.52)
    far = paint(far.convert("RGBA"), 0.055, 11)

    walk = PAD + 1240                      # ফুটপাতের পেছনের রেখা
    curb = PAD + 1244                      # কার্ব
    mid = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    md = ImageDraw.Draw(mid)
    # দোকানের সারি / বাড়ির নিচতলা
    rnd = np.random.default_rng(88)
    x = -80
    while x < CW:
        bw = int(rnd.integers(150, 260))
        vgrad_box(mid, (x, walk - 360, x + bw, walk), (34, 37, 47), (19, 21, 28))
        md = ImageDraw.Draw(mid)
        md.rectangle([x, walk - 360, x + 8, walk], fill=(12, 15, 20, 255))
        # বন্ধ শাটার
        if rnd.random() < 0.55:
            sy = walk - 190
            md.rectangle([x + 26, sy, x + bw - 26, walk - 16], fill=(26, 28, 33, 255))
            for k in range(int(sy), walk - 16, 14):
                md.line([(x + 26, k), (x + bw - 26, k)], fill=(40, 43, 50, 140), width=2)
            md.rectangle([x + 26, walk - 16, x + bw - 26, walk], fill=(20, 22, 27, 255))
        else:
            # জ্বলজ্বলে দোকানের জানালা (উষ্ণ)
            wy0, wy1 = walk - 210, walk - 40
            vgrad_box(mid, (x + 30, wy0, x + bw - 30, wy1), (120, 96, 62), (78, 60, 40))
            md = ImageDraw.Draw(mid)
            md.rectangle([x + 30, wy0, x + bw - 30, wy1], outline=(24, 26, 30, 255),
                         width=6)
            md.line([(x + bw // 2, wy0), (x + bw // 2, wy1)],
                    fill=(24, 26, 30, 255), width=6)
            mid = glow(mid, x + bw // 2, (wy0 + wy1) // 2, 190, (255, 186, 110), 0.30, 2.0)
            md = ImageDraw.Draw(mid)
        # জানালার সারি
        for wy in range(walk - 340, walk - 210, 46):
            for wx in range(x + 24, x + bw - 24, 44):
                if rnd.random() < 0.5:
                    md.rectangle([wx, wy, wx + 20, wy + 26],
                                 fill=(230, 198, 138, int(120 + 80 * rnd.random())))
        x += bw + int(rnd.integers(6, 14))

    # ফুটপাত + কার্ব
    vgrad_box(mid, (0, walk, CW, curb), (44, 46, 54), (30, 32, 38))
    md = ImageDraw.Draw(mid)
    md.rectangle([0, walk - 8, CW, walk], fill=(14, 16, 21, 255))
    md.rectangle([0, curb - 12, CW, curb], fill=(58, 60, 68, 255))
    md.rectangle([0, curb - 4, CW, curb], fill=(22, 24, 29, 255))
    # কার্বের ওপর রাস্তার আলো
    mid = glow(mid, PAD + 330, walk + 30, 420, (140, 168, 210), 0.10, 2.0, ry=90)

    # রাস্তা — ভেজা অ্যাসফল্ট, ল্যাম্পের প্রতিফলন
    road = PAD + 1250
    vgrad_box(mid, (0, road, CW, CH), (26, 29, 36), (12, 14, 18))
    md = ImageDraw.Draw(mid)
    rnd2 = np.random.default_rng(21)
    for i in range(70):
        yy = road + rnd2.uniform(6, CH - road)
        xx = rnd2.uniform(0, CW)
        ln = rnd2.uniform(40, 180)
        md.line([(xx, yy), (xx + ln, yy + rnd2.uniform(-3, 3))],
                fill=(44, 48, 58, int(20 + 30 * rnd2.random())),
                width=1 if rnd2.random() < 0.7 else 2)
    # স্ট্রিট ল্যাম্প — পোস্ট + উষ্ণ আলো + ভেজা প্রতিফলন
    for i in range(2):
        lx = PAD + (150 if i == 0 else 900)
        py = walk - 20
        md.rectangle([lx - 8, py - 520, lx + 8, py], fill=(16, 18, 24, 255))
        md.line([(lx, py - 512), (lx + 92, py - 536)], fill=(16, 18, 24, 255), width=9)
        # শেড — নিচের দিকে খোলা কৌণিক ছাতা
        md.polygon([(lx + 74, py - 552), (lx + 146, py - 552),
                    (lx + 132, py - 524), (lx + 88, py - 524)],
                   fill=(30, 33, 40, 255))
        md.polygon([(lx + 80, py - 526), (lx + 140, py - 526),
                    (lx + 134, py - 520), (lx + 86, py - 520)],
                   fill=(255, 232, 186, 250))
        mid = glow(mid, lx + 110, py - 512, 320, (255, 196, 130), 0.50, 1.9)
        mid = glow(mid, lx + 110, py - 516, 96, (255, 226, 182), 0.50, 2.4)
        # ভেজা রাস্তায় আলোর স্তম্ভ
        mid = glow(mid, lx + 100, PAD + 1560, 150, (255, 190, 124), 0.34, 1.7, ry=300)
        md = ImageDraw.Draw(mid)

    # দোকানের জানালার ভেজা প্রতিফলন — লম্বা, নরম, উষ্ণ থাম
    refl = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    rf = ImageDraw.Draw(refl)
    for lxx in (170, 500, 800):
        for i in range(6):
            u = i / 5.0
            yy = road + 6 + u * 300
            wdt = 84 + 66 * u
            rf.rectangle([PAD + lxx - wdt / 2, yy, PAD + lxx + wdt / 2, yy + 40],
                         fill=(255, 182, 108, int(52 * (1 - u) + 14)))
    refl = refl.filter(ImageFilter.GaussianBlur(18))
    mid = Image.alpha_composite(mid, refl)
    md = ImageDraw.Draw(mid)
    # ভেজা অ্যাসফল্টে লম্বা হাইলাইট
    md = ImageDraw.Draw(mid)
    rndw = np.random.default_rng(63)
    for i in range(26):
        x0 = rndw.uniform(-40, CW)
        y0 = rndw.uniform(road + 10, CH)
        ln = rndw.uniform(60, 260)
        md.line([(x0, y0), (x0 + rndw.uniform(-30, 30), y0 + ln)],
                fill=(120, 140, 170, int(10 + 18 * rndw.random())), width=1)

    # কুয়াশা-স্তর
    mid = haze(mid, (38, 54, 78), 0.16, 0.30, 0.66)
    mid = paint(mid, 0.045, 12)

    # বৃষ্টি (আলাদা লেয়ার, ক্যামেরার কাছের)
    rain = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rain)
    rnd3 = np.random.default_rng(5)
    for i in range(300):
        x0 = rnd3.uniform(-100, CW)
        sp = 1500 * (0.5 + rnd3.random())
        y0 = (rnd3.uniform(0, CH) + t * sp) % (CH + 300) - 150
        ln = 40 + 90 * rnd3.random()
        rd.line([(x0, y0), (x0 - 0.24 * ln, y0 + ln)],
                fill=(176, 204, 228, int(24 + 32 * rnd3.random())), width=1)

    # সামনের পরত — কার্বের কোণ, জলের খাঁজ
    fore = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fore)
    fd.rectangle([0, PAD + 1720, CW, CH], fill=(8, 10, 13, 255))
    fd.polygon([(0, PAD + 1640), (240, PAD + 1700), (0, CH)], fill=(10, 12, 16, 245))
    fore = fore.filter(ImageFilter.GaussianBlur(15))
    return [(far, 0.20), (mid, 0.58), (rain, 1.12)], [(fore, 1.40)], 1560


# ---------------------------------------------------------------- দৃশ্য: পুরনো ঘর (ফ্ল্যাশব্যাক)
def room_flashback(t=0.0):
    """পুরনো ঘর, বিকেলের আলো — উষ্ণ, ধুলো-ভরা স্মৃতি।"""
    far = Image.new("RGBA", (CW, CH), (0, 0, 0, 255))
    vgrad_box(far, (0, 0, CW, CH), (86, 68, 52), (44, 34, 27))
    far = paint(far, 0.14, 15)

    wall = far
    rnd = np.random.default_rng(31)
    # নরম স্যাঁতসেঁতে দাগ
    stain = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stain)
    for i in range(12):
        cx0, cy0 = rnd.uniform(0, CW), rnd.uniform(0, CH * 0.72)
        r = rnd.uniform(120, 300)
        sd.ellipse([cx0 - r, cy0 - r * 0.6, cx0 + r, cy0 + r * 0.6],
                   fill=(52, 40, 32, int(rnd.uniform(18, 34))))
    wall = Image.alpha_composite(wall, stain.filter(ImageFilter.GaussianBlur(52)))
    wd = ImageDraw.Draw(wall)
    # ফাটল
    for i in range(4):
        x0, y0 = rnd.uniform(0, CW * 0.55), rnd.uniform(PAD + 200, PAD + 900)
        pts = [(x0, y0)]
        for k in range(7):
            x0 += rnd.uniform(-34, 34)
            y0 += rnd.uniform(28, 66)
            pts.append((x0, y0))
        wd.line(pts, fill=(40, 30, 24, 150), width=2)
    # সিলিং-রেখা + স্কার্টিং
    vgrad_box(wall, (0, 0, CW, PAD + 120), (34, 26, 21), (58, 45, 36))
    wd = ImageDraw.Draw(wall)
    wd.line([(0, PAD + 120), (CW, PAD + 120)], fill=(46, 35, 28, 255), width=4)
    wd.rectangle([0, PAD + 1400, CW, PAD + 1432], fill=(56, 42, 32, 255))
    wd.rectangle([0, PAD + 1432, CW, PAD + 1440], fill=(30, 22, 18, 255))

    mid = wall
    # ---------------------------------------------------------- জানালা (ডান)
    wx0, wy0, wx1, wy1 = PAD + 620, PAD + 300, PAD + 1080, PAD + 980
    out = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    vgrad_box(out, (wx0, wy0, wx1, wy1), (255, 240, 206), (238, 208, 152))
    od = ImageDraw.Draw(out)
    for i in range(8):                        # বাইরে গাছের ছায়া
        gx = wx0 + rnd.uniform(0, wx1 - wx0)
        gy = wy0 + rnd.uniform(0, 150)
        r = rnd.uniform(50, 110)
        od.ellipse([gx - r, gy - r * 0.5, gx + r, gy + r * 0.5],
                   fill=(126, 132, 82, 80))
    mid = Image.alpha_composite(mid, out.filter(ImageFilter.GaussianBlur(16)))
    wd = ImageDraw.Draw(mid)
    # ফ্রেম — চারটি আলাদা বার (ভেতরটা খোলা থাকবে)
    for bar in [(wx0 - 26, wy0 - 26, wx1 + 26, wy0),
                (wx0 - 26, wy1, wx1 + 26, wy1 + 26),
                (wx0 - 26, wy0 - 26, wx0, wy1 + 26),
                (wx1, wy0 - 26, wx1 + 26, wy1 + 26)]:
        wd.rectangle(bar, fill=(64, 48, 36, 255))
    wd.rectangle([wx0 - 26, wy0 - 26, wx1 + 26, wy0 - 16], fill=(86, 66, 48, 255))
    # শিক
    wd.rectangle([(wx0 + wx1) / 2 - 7, wy0, (wx0 + wx1) / 2 + 7, wy1],
                 fill=(58, 44, 34, 255))
    wd.rectangle([wx0, wy0 + (wy1 - wy0) * 0.52, wx1, wy0 + (wy1 - wy0) * 0.52 + 14],
                 fill=(58, 44, 34, 255))

    # পর্দা — রড, ভাঁজ, দুপাশে আধা ঢাকা
    curt = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    cd = ImageDraw.Draw(curt)
    cd.rectangle([wx0 - 190, wy0 - 78, wx1 + 30, wy0 - 62], fill=(48, 37, 27, 255))
    # বাঁ পর্দা — আলো-ছায়ার ভাঁজ (প্রতিটি ভাঁজ আলাদা, ফাঁক আছে)
    n_fold, span, x0c = 9, 205, wx0 - 200
    for i in range(n_fold):
        u = i / (n_fold - 1)
        x = x0c + u * span
        fw = span / n_fold - 5
        lit = 0.5 + 0.5 * math.cos(u * 8.0)
        base = 96 + 74 * lit
        bot = wy1 + 44 - 10 * math.cos(u * 3.14159)
        cd.polygon([(x, wy0 - 62), (x + fw, wy0 - 62),
                    (x + fw + 10, bot), (x + 10, bot)],
                   fill=(int(base), int(base * 0.74), int(base * 0.54), 250))
    # ছায়ার ফাঁক
    for i in range(n_fold):
        u = i / (n_fold - 1)
        x = x0c + u * span - 3
        cd.line([(x, wy0 - 60), (x + 10, wy1 + 52)], fill=(52, 38, 28, 150), width=3)
    mid = Image.alpha_composite(mid, curt)

    # দেয়ালে ছবি (কাচের ঝিলিক সহ)
    wd = ImageDraw.Draw(mid)
    for fx, fy, fw, fh in [(PAD + 180, PAD + 300, 210, 240), (PAD + 250, PAD + 580, 150, 180)]:
        wd.rectangle([fx - 8, fy - 8, fx + fw + 8, fy + fh + 8], fill=(52, 38, 28, 255))
        vgrad_box(mid, (fx, fy, fx + fw, fy + fh), (96, 84, 66), (62, 52, 40))
        wd = ImageDraw.Draw(mid)
        wd.ellipse([fx + fw * 0.34, fy + fh * 0.2, fx + fw * 0.66, fy + fh * 0.52],
                   fill=(58, 46, 36, 255))
        wd.polygon([(fx + fw * 0.18, fy + fh), (fx + fw * 0.5, fy + fh * 0.5),
                    (fx + fw * 0.84, fy + fh)], fill=(52, 42, 32, 255))
        wd.line([(fx + 12, fy + 10), (fx + fw - 40, fy + fh - 30)],
                fill=(210, 196, 168, 40), width=8)
    # দেয়াল-ঘড়ি
    wd.ellipse([PAD + 210, PAD + 850, PAD + 310, PAD + 950], fill=(58, 44, 32, 255),
               outline=(84, 66, 48, 255), width=6)
    wd.ellipse([PAD + 224, PAD + 864, PAD + 296, PAD + 936], fill=(196, 176, 138, 255))
    wd.line([(PAD + 260, PAD + 900), (PAD + 260, PAD + 872)], fill=(40, 30, 22, 255), width=5)
    wd.line([(PAD + 260, PAD + 900), (PAD + 284, PAD + 908)], fill=(40, 30, 22, 255), width=4)

    # সূর্য-রশ্মি (জানালা থেকে বাঁ দিকে নামে)
    ray = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    ImageDraw.Draw(ray).polygon(
        [(wx0 + 40, wy0 + 60), (wx1, wy0 + 40), (PAD + 520, CH), (PAD - 60, CH)],
        fill=(255, 214, 158, 26))
    mid = Image.alpha_composite(mid, ray.filter(ImageFilter.GaussianBlur(60)))
    mid = glow(mid, wx0 + 120, wy0 + 300, 340, (255, 206, 150), 0.20, 2.0, ry=300)
    mid = paint(mid, 0.05, 3)

    # ---------------------------------------------------------- মেঝে, খাট, ট্রাঙ্ক
    floor_y = PAD + 1440
    near = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    vgrad_box(near, (0, floor_y, CW, CH), (86, 66, 48), (34, 26, 20))
    nd = ImageDraw.Draw(near)
    rnd4 = np.random.default_rng(7)
    for i in range(20):
        u = i / 19.0
        yy = floor_y + (CH - floor_y) * (u ** 1.6)
        nd.line([(0, yy), (CW, yy)], fill=(48, 36, 26, 120), width=max(1, int(1 + 3 * u)))
    for i in range(10):
        xb = -PAD + (CW + PAD * 2) * (i / 9.0)
        nd.line([(PAD + W / 2 + (xb - PAD - W / 2) * 0.3, floor_y), (xb, CH)],
                fill=(38, 28, 21, 110), width=2)
    near = light_pool(near, [PAD + 220, floor_y - 40, PAD + 1000, floor_y + 380],
                      (255, 208, 148), 100, 100)
    nd = ImageDraw.Draw(near)

    # খাট — কাঠের ফ্রেম, দড়ির বুনন, বালিশ
    bx0, bx1 = -30, 520
    by0, by1 = PAD + 1330, PAD + 1420
    nd.polygon([(bx0, by0), (bx1, by0 - 14), (bx1 - 10, by1 - 10), (bx0, by1 + 6)],
               fill=(92, 68, 46, 255))
    # দড়ির বুনন
    for i in range(16):
        u = i / 15.0
        xa = bx0 + (bx1 - bx0) * u
        nd.line([(xa, by0 + 6 - 14 * u), (xa + 26, by1 - 2)], fill=(126, 98, 66, 150), width=2)
        nd.line([(xa + 26, by0 - 8 * u), (xa - 6, by1 - 8 + 6 * u)],
                fill=(112, 86, 58, 130), width=2)
    # পা
    for x in (60, bx1 - 90):
        nd.rectangle([x, by1 - 4, x + 22, PAD + 1490], fill=(70, 50, 34, 255))
    # বালিশ + চাদর
    nd.rounded_rectangle([10, by0 - 74, 190, by0 + 6], 18, fill=(206, 186, 152, 255))
    nd.line([(10, by0 - 30), (190, by0 - 36)], fill=(170, 150, 120, 255), width=3)
    nd.rounded_rectangle([190, by0 - 26, 340, by0 + 2], 10, fill=(148, 114, 82, 255))
    # টিনের ট্রাঙ্ক
    nd.rectangle([600, PAD + 1330, 860, PAD + 1432], fill=(52, 50, 46, 255))
    nd.rectangle([596, PAD + 1324, 864, PAD + 1344], fill=(72, 70, 64, 255))
    nd.line([(600, PAD + 1366), (860, PAD + 1366)], fill=(34, 32, 30, 255), width=4)
    nd.rectangle([712, PAD + 1356, 736, PAD + 1378], fill=(138, 112, 66, 255))
    nd.rectangle([620, PAD + 1392, 700, PAD + 1412], fill=(30, 28, 26, 255))
    nd.rectangle([760, PAD + 1392, 840, PAD + 1412], fill=(30, 28, 26, 255))
    near = paint(near, 0.055, 6)

    # ধুলো-কণা
    dust = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dust)
    rnd5 = np.random.default_rng(41)
    for i in range(140):
        x = rnd5.uniform(PAD + 60, PAD + 1020)
        y = (rnd5.uniform(PAD + 200, PAD + 1300) + t * rnd5.uniform(4, 16)) % CH
        r = rnd5.uniform(1.0, 3.0)
        dd.ellipse([x - r, y - r, x + r, y + r],
                   fill=(255, 236, 198, int(40 + 80 * rnd5.random())))

    fore = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fore)
    fd.rectangle([0, PAD + 1770, CW, CH], fill=(26, 18, 13, 255))
    fd.rectangle([0, 0, 80, CH], fill=(26, 18, 13, 220))
    fore = fore.filter(ImageFilter.GaussianBlur(18))
    return [(far, 0.18), (mid, 0.55), (near, 1.01), (dust, 1.06)], [(fore, 1.38)], 1500


# ---------------------------------------------------------------- দৃশ্য: টিএসসি ক্যান্টিন
def canteen_day(t=0.0):
    """টিএসসি ক্যান্টিন, টেবিল ৩ — দুপুরের আলো, ভাঙা ফ্যান, সিঙ্গারা-চা।

    ক্যামেরা টেবিলের দিকে; চারজন টেবিলের পেছনে দাঁড়ায় কিন্তু table-এর কিনারা
    কোমরের নিচটা ঢেকে দেয় — তাই দেখতে বসে থাকা লাগে (ground ≈ 1900)।"""
    # FAR: হলদেটে দেয়াল, জানালা দিয়ে ক্যাম্পাসের সবুজ, সিলিং
    far = Image.new("RGBA", (CW, CH), (0, 0, 0, 255))
    vgrad_box(far, (0, 0, CW, CH), (196, 184, 158), (128, 116, 96))
    far = paint(far, 0.11, 23)
    wd = ImageDraw.Draw(far)
    # সিলিং + কর্ণিশ
    vgrad_box(far, (0, 0, CW, PAD + 210), (92, 92, 88), (58, 58, 56))
    wd = ImageDraw.Draw(far)
    wd.rectangle([0, PAD + 210, CW, PAD + 232], fill=(150, 140, 118, 255))
    wd.rectangle([0, PAD + 232, CW, PAD + 240], fill=(96, 88, 74, 255))

    # জানালা (বাঁ দিকে) — বাইরে গাছের সবুজ আর রোদ
    wx0, wy0, wx1, wy1 = PAD - 40, PAD + 300, PAD + 400, PAD + 860
    out = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    vgrad_box(out, (wx0, wy0, wx1, wy1), (246, 240, 208), (206, 222, 176))
    od = ImageDraw.Draw(out)
    rnd = np.random.default_rng(12)
    for i in range(16):                       # গাছের পাতার ছায়া
        gx = wx0 + rnd.uniform(0, wx1 - wx0)
        gy = wy0 + rnd.uniform(0, (wy1 - wy0) * 0.7)
        r = rnd.uniform(40, 100)
        od.ellipse([gx - r, gy - r * 0.55, gx + r, gy + r * 0.55],
                   fill=(96, 132, 78, 90))
    far = Image.alpha_composite(far, out.filter(ImageFilter.GaussianBlur(22)))
    wd = ImageDraw.Draw(far)
    # জানালার গ্রিল + ফ্রেম
    for bar in [(wx0 - 22, wy0 - 22, wx1 + 22, wy0), (wx0 - 22, wy1, wx1 + 22, wy1 + 22),
                (wx0 - 22, wy0, wx0, wy1), (wx1, wy0, wx1 + 22, wy1)]:
        wd.rectangle(bar, fill=(120, 108, 88, 255))
    for i in range(1, 6):
        x = wx0 + (wx1 - wx0) * i / 6.0
        wd.line([(x, wy0), (x, wy1)], fill=(132, 120, 98, 255), width=6)
    wd.line([(wx0, (wy0 + wy1) / 2), (wx1, (wy0 + wy1) / 2)],
            fill=(132, 120, 98, 255), width=6)

    # দেয়ালে নোটিশ বোর্ড + মেনু বোর্ড
    bx0, by0, bx1, by1 = PAD + 470, PAD + 380, PAD + 900, PAD + 700
    wd.rectangle([bx0 - 14, by0 - 14, bx1 + 14, by1 + 14], fill=(112, 84, 58, 255))
    vgrad_box(far, (bx0, by0, bx1, by1), (74, 62, 48), (52, 44, 34))
    wd = ImageDraw.Draw(far)
    rnd2 = np.random.default_rng(33)
    for i in range(6):                        # চার্ট/কাগজ পিন করা
        px = bx0 + 20 + (i % 3) * 140
        py = by0 + 24 + (i // 3) * 150
        wd.rectangle([px, py, px + 110, py + 120], fill=(226, 220, 198, 255))
        for k in range(5):
            wd.line([(px + 10, py + 20 + k * 18), (px + 96, py + 20 + k * 18)],
                    fill=(120, 116, 104, 255), width=3)
        wd.ellipse([px + 48, py + 4, px + 62, py + 18], fill=(200, 60, 50, 255))
    # মেনু বোর্ড (ডান)
    mx0, my0 = PAD + 960, PAD + 330
    wd.rectangle([mx0, my0, mx0 + 260, my0 + 300], fill=(46, 48, 44, 255))
    wd.rectangle([mx0 + 8, my0 + 8, mx0 + 252, my0 + 292], fill=(30, 44, 38, 255))
    for k in range(6):
        wd.line([(mx0 + 22, my0 + 40 + k * 38), (mx0 + 230, my0 + 40 + k * 38)],
                fill=(196, 206, 176, 190), width=3)
    # দেয়ালে ঘড়ি
    ck = (PAD + 1150, PAD + 1070)
    wd.ellipse([ck[0] - 62, ck[1] - 62, ck[0] + 62, ck[1] + 62], fill=(52, 48, 42, 255),
               outline=(88, 82, 72, 255), width=6)
    wd.ellipse([ck[0] - 48, ck[1] - 48, ck[0] + 48, ck[1] + 48], fill=(226, 220, 202, 255))
    wd.line([(ck[0], ck[1]), (ck[0], ck[1] - 34)], fill=(40, 36, 30, 255), width=5)
    wd.line([(ck[0], ck[1]), (ck[0] + 26, ck[1] + 14)], fill=(40, 36, 30, 255), width=4)
    # ঝোলানো সাইনবোর্ড (ডান দিকে)
    wd.line([(PAD + 1120, PAD + 250), (PAD + 1120, PAD + 300)], fill=(70, 66, 58, 255), width=4)
    wd.rectangle([PAD + 990, PAD + 300, PAD + 1250, PAD + 364], fill=(46, 60, 52, 255))
    wd.rectangle([PAD + 998, PAD + 306, PAD + 1242, PAD + 358], fill=(32, 46, 40, 255))

    # দেয়ালের দাগ — আলাদা লেয়ারে, তারপর মিশ্রণ (ImageDraw আলফা ব্লেন্ড করে না)
    stain = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stain)
    for i in range(8):
        cx0, cy0 = rnd2.uniform(0, CW), rnd2.uniform(PAD + 260, PAD + 1200)
        r = rnd2.uniform(90, 220)
        sd.ellipse([cx0 - r, cy0 - r * 0.5, cx0 + r, cy0 + r * 0.5],
                   fill=(150, 136, 110, int(rnd2.uniform(16, 30))))
    far = Image.alpha_composite(far, stain.filter(ImageFilter.GaussianBlur(34)))
    wd = ImageDraw.Draw(far)

    mid = far
    # সিলিং ফ্যান (ভাঙা — এক পাখা ঝুলছে)
    fx, fy = PAD + 545, PAD + 128
    fd = ImageDraw.Draw(mid)
    fd.line([(fx, PAD - 40), (fx, fy - 18)], fill=(52, 48, 44, 255), width=7)
    fd.ellipse([fx - 28, fy - 30, fx + 28, fy + 22], fill=(62, 60, 56, 255),
               outline=(104, 100, 92, 255), width=4)
    for ang in (18, 138, 258):                # উপবৃত্তে ছড়ানো পাখা (নিচ থেকে দেখা)
        x2 = fx + 180 * math.cos(math.radians(ang))
        y2 = fy - 4 + 62 * math.sin(math.radians(ang))
        fd.line([(fx, fy - 4), (x2, y2)], fill=(78, 74, 66, 255), width=10)
        fd.ellipse([x2 - 46, y2 - 13, x2 + 46, y2 + 13], fill=(88, 84, 74, 255))
    # ভাঙা পাখা — শিক খুলে ঝুলছে
    fd.line([(fx + 6, fy + 6), (fx + 128, fy + 86)], fill=(70, 66, 58, 255), width=9)
    fd.ellipse([fx + 100, fy + 64, fx + 158, fy + 108], fill=(80, 76, 68, 255))

    # জানালার আলো মেঝে/দেয়ালে
    mid = glow(mid, (wx0 + wx1) / 2 + 60, PAD + 1080, 420, (255, 240, 196), 0.30, 1.9,
               ry=300)

    # NEAR: মেঝে, টেবিল, চেয়ার, প্লেট-চা
    near = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    floor_y = PAD + 1330
    vgrad_box(near, (0, floor_y, CW, CH), (146, 132, 108), (86, 76, 60))
    nd = ImageDraw.Draw(near)
    # মেঝের টাইল
    for i in range(6):
        yy = floor_y + i * i * 26 + 20
        nd.line([(0, yy), (CW, yy)], fill=(112, 100, 82, 120), width=2 + i)
    for i in range(11):
        xb = -PAD + (CW + PAD * 2) * (i / 10.0)
        nd.line([(PAD + W / 2 + (xb - PAD - W / 2) * 0.25, floor_y), (xb, CH)],
                fill=(106, 94, 76, 110), width=2)
    near = light_pool(near, [PAD + 120, floor_y, PAD + 760, PAD + 1700],
                      (255, 238, 194), 72, 90)
    nd = ImageDraw.Draw(near)

    # চেয়ারের পিঠ (চরিত্রের পেছনে, টেবিলের ওপাশে)
    for cxc in (40, CW - 40):
        nd.rounded_rectangle([cxc - 78, PAD + 1230, cxc + 78, PAD + 1430], 18,
                             fill=(96, 82, 64, 240))
        nd.rounded_rectangle([cxc - 62, PAD + 1246, cxc + 62, PAD + 1414], 14,
                             fill=(116, 100, 78, 210))
    near = paint(near, 0.05, 24)

    # FOREGROUND — ক্যামেরার কাছের টেবিল (চরিত্রের সামনে), প্লেট-চা-ফোন
    fore = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    fd2 = ImageDraw.Draw(fore)
    tb0, tb1 = PAD + 1480, PAD + 1690
    fd2.polygon([(-20, tb0), (CW + 20, tb0), (CW + 60, tb1), (-60, tb1)],
                fill=(162, 142, 110, 255))
    fd2.polygon([(-20, tb0), (CW + 20, tb0), (CW + 20, tb0 + 12), (-20, tb0 + 12)],
                fill=(198, 178, 142, 255))
    fd2.rectangle([0, tb1, CW, CH], fill=(118, 102, 78, 255))
    fd2.line([(0, tb1), (CW, tb1)], fill=(146, 128, 100, 255), width=4)
    # প্লেট + সিঙ্গারা
    fd2.ellipse([96, tb0 + 54, 306, tb0 + 126], fill=(232, 228, 216, 255))
    fd2.ellipse([112, tb0 + 64, 292, tb0 + 116], fill=(248, 244, 232, 255))
    for sx, sy in [(170, tb0 + 86), (228, tb0 + 98), (204, tb0 + 72)]:
        fd2.polygon([(sx, sy - 20), (sx + 32, sy), (sx, sy + 20), (sx - 32, sy)],
                    fill=(190, 146, 80, 255))
        fd2.line([(sx - 18, sy - 8), (sx + 18, sy + 7)], fill=(152, 112, 58, 255), width=3)
    # চায়ের কাপ
    for cx_, cy_ in [(430, tb0 + 78), (492, tb0 + 108), (588, tb0 + 70),
                     (742, tb0 + 104), (806, tb0 + 68), (352, tb0 + 120)]:
        fd2.rounded_rectangle([cx_ - 26, cy_ - 30, cx_ + 26, cy_ + 28], 8,
                              fill=(240, 236, 224, 255))
        fd2.ellipse([cx_ - 22, cy_ - 26, cx_ + 22, cy_ - 8], fill=(150, 104, 60, 255))
        fd2.arc([cx_ + 24, cy_ - 18, cx_ + 56, cy_ + 14], -80, 80,
                fill=(234, 230, 218, 255), width=6)
    # ফোন — স্ক্রিন জ্বলছে
    fd2.rounded_rectangle([600, tb0 + 108, 706, tb0 + 232], 14, fill=(26, 28, 32, 255))
    fd2.rounded_rectangle([610, tb0 + 118, 696, tb0 + 222], 9, fill=(58, 86, 116, 255))
    fore = glow(fore, 653, tb0 + 170, 150, (120, 170, 230), 0.34, 1.8)
    fd2 = ImageDraw.Draw(fore)
    fore = fore.filter(ImageFilter.GaussianBlur(2.2))
    return [(far, 0.24), (mid, 0.55), (near, 1.02)], [(fore, 1.30)], 1900


SCENES = {
    "office": office_night,
    "street": street_night,
    "room": room_flashback,
    "canteen": canteen_day,
}
