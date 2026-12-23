"""পুরো শরীরের ফ্ল্যাট চরিত্র — আরিফ, সিকদার, বাবা, কিশোর আরিফ।

মাথাটা style.py-রই (একই রেখা, একই চোখ-ভুরু-মুখ), তার নিচে স্যুট-শার্টের torso,
দুই হাত আর দুই পা ক্যাপসুলে — মোটা কালো রেখা, তার ভেতরে ফ্ল্যাট রঙ।

    python3 cast.py            # build/cast-sheet.png
"""

import math
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
sys.path.insert(0, HERE)
import style as ST          # noqa: E402

INK = ST.INK
SKIN = ST.PAL

CAST = {
    "arif": dict(
        skin=(174, 118, 80), hair=(52, 40, 32), hair_style="cap",
        jacket=(250, 247, 238), shirt=(250, 247, 238), tie=None,
        sash=(176, 52, 44), trouser=(154, 140, 126), shoe=(74, 62, 56),
        cuff=(250, 247, 238)),
    "sikdar": dict(
        skin=(160, 106, 70), hair=(70, 58, 50), hair_style="cap", grey=True,
        jacket=(150, 72, 74), shirt=(252, 248, 240), tie=None,
        sash=(222, 176, 72), trouser=(96, 86, 90), shoe=(64, 54, 50),
        cuff=(252, 248, 240), moustache=True, heavier=1.10),
    "baba": dict(
        skin=(150, 100, 66), hair=(246, 244, 238), hair_style="bald",
        jacket=(250, 247, 238), shirt=(250, 247, 238), tie=None,
        sash=(198, 84, 62), trouser=(150, 136, 116), shoe=(96, 84, 70),
        cuff=(250, 247, 238), glasses=True, moustache=True, beard=True,
        beard_colour=(249, 247, 242), moustache_colour=(226, 219, 206), thin=0.94),
    "young": dict(
        skin=(174, 118, 80), hair=(52, 40, 32), hair_style="cap",
        jacket=(250, 247, 238), shirt=(250, 247, 238), tie=None,
        sash=(178, 149, 121), trouser=(140, 123, 107), shoe=(70, 60, 54),
        cuff=(250, 247, 238), teen=0.90),
}


def _cap(pen, a, b, w, fill):
    """ফ্ল্যাট ক্যাপসুল: আগে কালিতে মোটা, তারপর রঙে।"""
    d = pen.d
    lw = pen.lw
    pa, pb = pen.p(a), pen.p(b)
    r = w * pen.W * pen.S / 2.0
    d.line([pa, pb], fill=INK, width=int(r * 2 + lw * 2))
    for q in (pa, pb):
        d.ellipse([q[0] - r - lw, q[1] - r - lw, q[0] + r + lw, q[1] + r + lw], fill=INK)
    d.line([pa, pb], fill=fill, width=int(r * 2))
    for q in (pa, pb):
        d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=fill)


def _caps(pen, segs):
    """সব ক্যাপসুলের কালি আগে, তারপর সব রঙ — জোড়ার সেলাই ঢেকে যায়।"""
    d = pen.d
    lw = pen.lw
    for a, b, w, _f in segs:
        pa, pb = pen.p(a), pen.p(b)
        r = w * pen.W * pen.S / 2.0
        d.line([pa, pb], fill=INK, width=int(r * 2 + lw * 2))
        for q in (pa, pb):
            d.ellipse([q[0] - r - lw, q[1] - r - lw, q[0] + r + lw, q[1] + r + lw], fill=INK)
    for a, b, w, f in segs:
        pa, pb = pen.p(a), pen.p(b)
        r = w * pen.W * pen.S / 2.0
        d.line([pa, pb], fill=f, width=int(r * 2))
        for q in (pa, pb):
            d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=f)


def _joint(a, ang, ln):
    r = math.radians(ang)
    return (a[0] + math.sin(r) * ln, a[1] + math.cos(r) * ln)


def head_png(name, hpix, blink=0.0, look=(0.0, 0.0), mouth=0.0, smile=0.35,
             nod=0.0, turn=0.0):
    sp = dict(CAST[name])
    W = hpix / (2 * ST.HEAD_RX)          # এই W-তে মাথার প্রস্থ = hpix
    S = 3
    cw, chh = int(W * 1.35 * S), int(W * 1.85 * S)
    im = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pen = ST.Pen(d, W, S, off=(cw / 2 - 0.5 * W * S, chh * 0.50 - ST.HEAD_CY * W * S))
    cx, cy = 0.5, ST.HEAD_CY + nod * 0.012
    for sx in (-1, 1):
        pen.ell(cx + sx * (ST.HEAD_RX - 0.020), cy + 0.048, 0.050, 0.066, sp["skin"])
    pen.poly(ST.head_pts(cx, cy), sp["skin"])
    ST.draw_hair(pen, sp, cx, cy, ST.HEAD_RX, ST.HEAD_RY)
    ST.draw_face(pen, sp, cx, cy, blink=blink, smile=smile, look=look, mouth=mouth)
    # কান সবার ওপরে
    for sx in (-1, 1):
        pen.ell(cx + sx * (ST.HEAD_RX - 0.020), cy + 0.048, 0.046, 0.060, sp["skin"])
    bb = im.split()[3].getbbox()
    out = im.crop(bb)
    return out.resize((max(2, out.width // S), max(2, out.height // S)), Image.LANCZOS)


def figure(name, Hpx, pose=None, blink=0.0, look=(0.0, 0.0), mouth=0.0,
           smile=0.35, nod=0.0):
    """পুরো শরীর — Hpx উচ্চতা, নিচের কিনারায় পা।"""
    sp = dict(CAST[name])
    pose = dict(dict(armL=8, armR=8, elbowL=6, elbowR=6, legL=4, legR=4,
                     lean=0.0), **(pose or {}))
    heavy = sp.get("heavier", 1.0) * sp.get("thin", 1.0)
    teen = sp.get("teen", 1.0)
    S = 2
    W = Hpx / ST.AR * 1.0            # যাতে Pen-এর মাপ ঠিক থাকে
    im = Image.new("RGBA", (int(Hpx * 1.05), int(Hpx * 1.12)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Pen: ১ একক = শরীরের উচ্চতা; নিচের কেন্দ্রে পা
    Wp = Hpx / S
    pen = ST.Pen(d, Wp, S, off=(im.width / 2 - 0.5 * Wp * S, im.height - Hpx - 0.02 * Hpx))
    L = 1.0                          # সব মাপ শরীরের উচ্চতার অনুপাতে

    hipY = 0.575
    shY = 0.315
    headTop = 0.015
    headH = 0.228
    hw = 0.126 * heavy               # কাঁধের অর্ধ-প্রস্থ
    waist = 0.106 * heavy
    hipw = 0.112 * heavy
    armW, legW = 0.047 * heavy, 0.055 * heavy
    upper, fore_ = 0.150, 0.140
    thigh, shin = 0.200, 0.190

    skin = sp["skin"]
    jack = sp["jacket"]

    # ---- পা (আগে সব কালি, তারপর সব রঙ — নইলে হাঁটুর সেলাই দেখা যায়)
    segs = []
    for side, ang in (("L", pose["legL"]), ("R", -pose["legR"])):
        hip = (0.5 + (0.052 if side == "L" else -0.052) * heavy, hipY)
        knee = _joint(hip, ang, thigh)
        ankle = _joint(knee, ang * 0.35, shin)
        segs.append((hip, knee, legW, sp["trouser"]))
        segs.append((knee, ankle, legW * 0.86, sp["trouser"]))
        pen.ell(ankle[0] + 0.012 * (1 if side == "L" else -1), ankle[1] + 0.030,
                0.054, 0.020, sp["shoe"])
    _caps(pen, segs)

    # ---- হাত (দুটোই torso-র পেছনে)
    arms = []

    def arm_segs(side, a_ang, e_ang, out):
        sx = 1 if side == "L" else -1
        sh = (0.5 + sx * hw * 0.74, shY + 0.074)
        el = _joint(sh, sx * a_ang, upper)
        wr = _joint(el, sx * (a_ang + e_ang), fore_)
        out.append((sh, el, armW, jack))
        out.append((el, wr, armW * 0.88, jack))
        return wr

    wristR = arm_segs("R", pose["armR"], pose["elbowR"], arms)
    wristL = arm_segs("L", pose["armL"], pose["elbowL"], arms)
    _caps(pen, arms)
    for wr in (wristL, wristR):
        pen.ell(wr[0], wr[1] + 0.004, 0.034, 0.037, skin)      # হাত

    # ---- কোমর-প্যান্ট (হিপের জোড় ঢেকে দেয়, মাঝে কুঁচকির খাঁজ)
    pl, pr = 0.5 - hipw, 0.5 + hipw
    pen.poly([(pl, hipY - 0.060), (pl + 0.004, hipY + 0.070), (0.5 - 0.014, hipY + 0.074),
              (0.5, hipY + 0.004), (0.5 + 0.014, hipY + 0.074), (pr - 0.004, hipY + 0.070),
              (pr, hipY - 0.060)], sp["trouser"], lw=False)

    # ---- torso (জ্যাকেট): কাঁধ গোল, কোমরে সরু
    tl, tr = 0.5 - hw, 0.5 + hw
    wl, wr_ = 0.5 - waist, 0.5 + waist
    nb = 0.5 - 0.042, shY - 0.010
    nb2 = 0.5 + 0.042, shY - 0.010
    def shoulder(sx):                     # গ neck থেকে কাঁধের ডগা — গোল বাঁক
        ax = 0.5 + sx * 0.048
        ay = shY + 0.086
        rx0, ry0 = hw - 0.048, 0.098
        out = []
        for i in range(13):
            t = (math.pi / 2) * i / 12
            out.append((ax + sx * rx0 * math.sin(t), ay - ry0 * math.cos(t)))
        return out

    body = shoulder(-1)
    body += [(tl - 0.002, shY + 0.140), (wl, hipY - 0.055), (wl, hipY + 0.008),
             (wr_, hipY + 0.008), (wr_, hipY - 0.055), (tr + 0.002, shY + 0.140)]
    body += shoulder(1)[::-1]
    pen.poly(body, jack)

    # ---- খোলা গলা (V) + আড়াআড়ি sash
    pen.poly([(0.5 - 0.048, shY - 0.016), (0.5 + 0.048, shY - 0.016),
              (0.5, shY + 0.084)], sp["skin"], lw=False)
    if sp.get("sash"):
        sw = 0.030
        pen.poly([(0.5 - 0.098, shY + 0.010), (0.5 - 0.098 + sw, shY - 0.002),
                  (0.5 + 0.104, hipY - 0.042), (0.5 + 0.104 - sw, hipY - 0.030)],
                 sp["sash"], lw=False)
        for k in (-1, 1):
            pen.line([(0.5 - 0.098 + 0.009 + k * 0.006, shY + 0.020),
                      (0.5 + 0.104 - 0.009 + k * 0.006, hipY - 0.052)],
                     (250, 247, 238), w=pen.s(0.0022))

    # ---- গলা + মাথা
    pen.rrect(0.5 - 0.031, shY - 0.060, 0.5 + 0.031, shY + 0.010, 0.012, skin)
    hp = int(headH * Hpx)
    head = head_png(name, hp, blink=blink, look=look, mouth=mouth, smile=smile, nod=nod)
    hx = int(im.width / 2 - head.width / 2)
    hy = int(im.height - Hpx + headTop * Hpx - head.height * 0.10)
    im.alpha_composite(head, (hx, hy))

    if pose.get("lean"):
        im = im.rotate(pose["lean"], resample=Image.BICUBIC,
                       center=(im.width / 2, im.height))
    bb = im.split()[3].getbbox()
    return im.crop(bb) if bb else im


def main():
    os.makedirs(BUILD, exist_ok=True)
    tiles = []
    for n in ("arif", "sikdar", "baba", "young"):
        for pose, act in ((dict(), dict(blink=0.0, smile=0.3)),
                          (dict(armL=62, elbowL=58, armR=10, nod=-0.4),
                           dict(blink=1.0, mouth=0.6)),
                          (dict(armL=-58, elbowL=20, armR=-6, legL=10, legR=6),
                           dict(blink=0.0, smile=1.0))):
            f = figure(n, 620, pose, **act)
            bg = Image.new("RGBA", f.size, (235, 232, 226, 255))
            bg.alpha_composite(f)
            tiles.append(bg.convert("RGB").resize((int(f.width * 620 / 760),
                                                   int(f.height * 620 / 760))))
    w = max(t.width for t in tiles)
    h = max(t.height for t in tiles)
    cols = 3
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (w + 6), rows * (h + 6)), (30, 30, 30))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
    sheet.save(os.path.join(BUILD, "cast-sheet.png"))
    print("cast-sheet.png", sheet.size)


if __name__ == "__main__":
    main()
