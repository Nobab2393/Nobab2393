"""পুতুল চরিত্রের রেফারেন্স শিট — মডেল শিট + কাটা অংশ + মাথা + রঙ।

    python3 reference.py
        build/puppet-ref-1.png   ৪ চরিত্র · সামনে / ৩-৪ / পেছনে / কাটা অংশ
        build/puppet-ref-2.png   মাথার ভাব · উচ্চতার ছক · রঙের প্যালেট
"""

import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
import rig                      # noqa: E402
import style as ST              # noqa: E402
import cast as FC               # noqa: E402
import btext                    # noqa: E402

BUILD = os.path.join(HERE, "build")
CREAM = (247, 241, 230)
INK = (54, 41, 33)
SOFT = (160, 132, 106)
LINE = (222, 208, 190)
PAPER = (252, 248, 240)

NAMES = [("arif", "আরিফ", "ড্রাইভার · ছদ্মবেশে"),
         ("sikdar", "সিকদার", "হিসাবরক্ষক · খলনায়ক"),
         ("baba", "বাবা", "আট বছর জেলে"),
         ("young", "কিশোর আরিফ", "ভিড়ের মাঝে")]
B = btext.B()


def canvas(w, h):
    im = Image.new("RGBA", (w, h), CREAM + (255,))
    d = ImageDraw.Draw(im)
    return im, d


def fit(im, h):
    s = h / im.height
    return im.resize((max(2, int(im.width * s)), max(2, int(h))), Image.LANCZOS)


# ---------------------------------------------------------------- কাটা অংশ
def pieces(name, U=600):
    """৯টা আলাদা কাটা টুকরো — সব একই স্কেলে (১ একক = U পিক্সেল)।"""
    sp = dict(FC.CAST[name])
    out = []
    bh = rig.B

    def blank(w=0.70, h=0.80, cx=0.0, cy=0.0):
        im = Image.new("RGBA", (int(w * U), int(h * U)), (0, 0, 0, 0))
        pen = ST.Pen(ImageDraw.Draw(im), U, 1,
                     off=(im.width / 2 - cx * U, im.height / 2 - cy * U))
        return im, pen

    def flat(im):
        bb = im.split()[3].getbbox()
        return im.crop(bb) if bb else im

    def seg(pen, L, w, col):
        rig._limb(pen, (0.0, -L / 2), (0.0, L / 2), w, col)
        rig._pin(pen, (0.0, -L / 2), w * 0.42)
        rig._pin(pen, (0.0, L / 2), w * 0.42)

    out.append(("১", "মাথা", FC.head_png(name, int(bh["headw"] * U))))
    # torso
    im, pen = blank(0.42, 0.34, cx=0.5, cy=0.36)
    J = rig.fk({})
    rig._torso(pen, J, sp, 1.0, "front")
    out.append(("২", "torso", flat(im)))
    # উপরের হাতা
    im, pen = blank(0.16, 0.30)
    seg(pen, bh["upper"], bh["armw"], rig.sleeve_col(sp))
    out.append(("৩", "হাতা", flat(im)))
    # হাত (কনুই → মুঠি)
    im, pen = blank(0.18, 0.34)
    rig._limb(pen, (0.0, -bh["fore"] / 2 - bh["hand"] * 0.4),
              (0.0, bh["fore"] / 2 - bh["hand"] * 0.4), bh["forw"], rig.sleeve_col(sp))
    rig._limb(pen, (0.0, bh["fore"] / 2 - bh["hand"] * 0.4),
              (0.0, bh["fore"] / 2 + bh["hand"] * 0.6), bh["handw"] * 0.82, sp["skin"])
    rig._pin(pen, (0.0, -bh["fore"] / 2 - bh["hand"] * 0.4), bh["forw"] * 0.42)
    rig._pin(pen, (0.0, bh["fore"] / 2 - bh["hand"] * 0.4), bh["forw"] * 0.38)
    out.append(("৪", "হাত", flat(im)))
    # থাই / নলা
    im, pen = blank(0.18, 0.34)
    seg(pen, bh["thigh"], bh["legw"], sp["trouser"])
    out.append(("৫", "থাই", flat(im)))
    im, pen = blank(0.18, 0.34)
    seg(pen, bh["shin"], bh["shinw"], sp["trouser"])
    out.append(("৬", "নলা", flat(im)))
    # জুতা
    im, pen = blank(0.26, 0.18)
    rig._limb(pen, (0.0, 0.0), (bh["foot"] * 1.5, bh["foot"] * 0.7),
              bh["footw"], sp["shoe"])
    rig._pin(pen, (0.0, 0.0), bh["footw"] * 0.34)
    out.append(("৭", "জুতা", flat(im)))
    return out


# ---------------------------------------------------------------- শিট ১
def sheet1():
    rows = len(NAMES)
    W = 2140
    col = [120, 320, 320, 320, 940]
    top = 200
    rh = 640
    H = top + rows * rh + 40
    im, d = canvas(W, H)
    B.draw(im, (40, 34), "পুতুল চরিত্র — রেফারেন্স", 62, color=INK + (255,), anchor="lt")
    B.draw(im, (40, 106), "২ডি কাটআউট · ১৪ জয়েন্ট · এক রিগে চারজন", 27,
           color=SOFT + (255,), anchor="lt")
    B.draw(im, (W - 40, 50), "শিট ১ / ২", 26, color=SOFT + (255,), anchor="rt")
    heads = ["সামনে", "৩∕৪", "পেছনে", "কাটা অংশ (৯ টুকরো)"]
    x = 40
    for i, hname in enumerate(heads):
        B.draw(im, (x + col[i] / 2, top - 40), hname, 24, color=SOFT + (255,), anchor="mt")
        x += col[i]
    for r, (name, label, sub) in enumerate(NAMES):
        y0 = top + r * rh
        d.line([(30, y0), (W - 30, y0)], fill=LINE, width=2)
        B.draw(im, (46, y0 + 26), label, 34, color=INK + (255,), anchor="lt")
        B.draw(im, (46, y0 + 70), sub, 21, color=SOFT + (255,), anchor="lt")
        for j, view in enumerate(("front", "34", "back")):
            f = rig.draw(name, 520, rig.P["stand"], blink=0.0, smile=0.5, view=view)
            f = fit(f, rh - 110)
            cx = 40 + sum(col[:j + 1]) + col[j + 1] / 2
            im.alpha_composite(f, (int(cx - f.width / 2), int(y0 + rh - 60 - f.height)))
        # কাটা অংশ
        px = 40 + sum(col[:4])
        pcs = pieces(name, 600)
        k = 0.70
        xx = px + 4
        for num, plabel, pim in pcs:
            p = pim.resize((max(2, int(pim.width * k)), max(2, int(pim.height * k))),
                           Image.LANCZOS)
            im.alpha_composite(p, (int(xx + 48 - p.width / 2), int(y0 + 108 + 104 - p.height / 2)))
            B.draw(im, (int(xx + 48), y0 + 296), num, 20, color=INK + (200,), anchor="mt")
            xx += 102
    B.draw(im, (40, H - 72), "১ মাথা · ২ torso · ৩ হাতা · ৪ হাত · ৫ থাই · ৬ নলা · ৭ জুতা",
           22, color=INK + (255,), anchor="lt")
    B.draw(im, (40, H - 40), "প্রতিটা টুকরো আলাদা কাগজ · গোল পিন = ঘোরার অক্ষ · torso ধরে বাকি সব",
           21, color=SOFT + (255,), anchor="lt")
    out = os.path.join(BUILD, "puppet-ref-1.png")
    im.convert("RGB").save(out)
    print(out, im.size)


# ---------------------------------------------------------------- শিট ২
def sheet2():
    W, H = 1660, 1980
    im, d = canvas(W, H)
    B.draw(im, (40, 34), "মাথা · উচ্চতা · রঙ", 62, color=INK + (255,), anchor="lt")
    B.draw(im, (40, 106), "ভাব, ছক আর প্যালেট — একই চার চরিত্র", 27,
           color=SOFT + (255,), anchor="lt")
    B.draw(im, (W - 40, 50), "শিট ২ / ২", 26, color=SOFT + (255,), anchor="rt")

    # ---- মাথার ভাব
    y0 = 168
    B.draw(im, (44, y0), "মাথার ভাব", 26, color=INK + (255,), anchor="lt")
    y0 += 44
    exps = [("সোজা", dict()), ("পলক", dict(blink=1.0)), ("কথা", dict(mouth=0.85)),
            ("হাসি", dict(smile=1.0))]
    cell = 200
    for r, (name, label, _s) in enumerate(NAMES):
        y = y0 + r * (cell + 26)
        B.draw(im, (44, y + cell // 2), label, 24, color=INK + (255,), anchor="lm")
        for c, (ename, kw) in enumerate(exps):
            h = FC.head_png(name, 150, **kw)
            h = fit(h, cell - 26)
            x = 260 + c * (cell + 30)
            im.alpha_composite(h, (int(x + cell / 2 - h.width / 2), y + (cell - h.height) // 2))
            if r == 0:
                B.draw(im, (x + cell // 2, y - 6), ename, 20, color=SOFT + (255,), anchor="mb")

    # ---- উচ্চতার ছক
    y2 = y0 + 4 * (cell + 26) + 30
    d.line([(34, y2), (W - 34, y2)], fill=LINE, width=2)
    B.draw(im, (44, y2 + 18), "উচ্চতা ও জয়েন্টের ছক", 26, color=INK + (255,), anchor="lt")
    base = y2 + 470
    xs = 200
    hh = 380
    for i, (name, label, _s) in enumerate(NAMES):
        f = rig.draw(name, hh, rig.P["stand"], blink=0.0, smile=0.5, want_map=True)
        img, tmap, J = f
        img = fit(img, hh)
        x = xs + i * 210
        im.alpha_composite(img, (x, base - img.height))
        d.line([(x - 20, base), (x + img.width + - 6, base)], fill=LINE, width=2)
        B.draw(im, (x + img.width // 2, base + 12), label, 21, color=SOFT + (255,), anchor="mt")
        if i == 0:                       # জয়েন্টের উচ্চতা
            for key, jlabel in (("band", "গলা"), ("shL", "কাঁধ"), ("hipL", "কোমর"),
                                ("kneeL", "হাঁটু"), ("ankL", "গোড়ালি")):
                pass
    # রুলার
    rx = xs + 4 * 210 + 40
    d.line([(rx, base - hh), (rx, base)], fill=SOFT, width=2)
    for frac, lab in ((0.0, "১.০"), (0.25, "০.৭৫"), (0.5, "০.৫০"), (0.75, "০.২৫"), (1.0, "০")):
        y = base - hh + frac * hh
        d.line([(rx - 8, y), (rx + 8, y)], fill=SOFT, width=2)
        B.draw(im, (rx + 16, int(y) - 12), lab, 19, color=SOFT + (255,), anchor="lt")
    B.draw(im, (rx + 16, base - hh - 30), "একক", 18, color=SOFT + (255,), anchor="lb")

    # ---- প্যালেট
    y3 = base + 66
    d.line([(34, y3), (W - 34, y3)], fill=LINE, width=2)
    B.draw(im, (44, y3 + 18), "রঙ", 26, color=INK + (255,), anchor="lt")
    keys = [("skin", "ত্বক"), ("hair", "চুল"), ("jacket", "পোশাক"), ("sash", "sash"),
            ("trouser", "প্যান্ট"), ("shoe", "জুতা")]
    for r, (name, label, _s) in enumerate(NAMES):
        sp = dict(FC.CAST[name])
        y = y3 + 62 + r * 62
        B.draw(im, (44, y + 16), label, 21, color=INK + (255,), anchor="lm")
        for c, (key, klab) in enumerate(keys):
            colr = sp.get(key) or sp.get("jacket")
            x = 260 + c * 210
            d.rounded_rectangle([x, y, x + 54, y + 34], 8, fill=colr + (255,),
                                outline=INK + (255,), width=2)
            B.draw(im, (x + 64, y + 2), klab, 17, color=SOFT + (255,), anchor="lt")
            B.draw(im, (x + 64, y + 18), "#%02X%02X%02X" % colr, 15,
                   color=INK + (255,), anchor="lt")
    out = os.path.join(BUILD, "puppet-ref-2.png")
    im.convert("RGB").save(out)
    print(out, im.size)


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    sheet1()
    sheet2()
