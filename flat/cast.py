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
        skin=(206, 154, 110), hair=(30, 26, 24), hair_style="cap",
        jacket=(46, 50, 64), shirt=(247, 245, 240), tie=(28, 32, 44),
        trouser=(40, 44, 56), shoe=(24, 24, 28), cuff=(247, 245, 240)),
    "sikdar": dict(
        skin=(198, 146, 102), hair=(48, 44, 42), hair_style="cap", grey=True,
        jacket=(92, 48, 62), shirt=(250, 248, 242), tie=(198, 150, 46),
        trouser=(60, 34, 44), shoe=(24, 20, 22), cuff=(250, 248, 242),
        moustache=True, heavier=1.10),
    "baba": dict(
        skin=(176, 124, 86), hair=(150, 146, 140), hair_style="bald",
        jacket=(232, 226, 212), shirt=(232, 226, 212), tie=None,
        trouser=(104, 92, 74), shoe=(60, 50, 40), cuff=(232, 226, 212),
        glasses=True, moustache=True, thin=0.94, cuffs=True),
    "young": dict(
        skin=(206, 154, 110), hair=(30, 26, 24), hair_style="cap",
        jacket=(240, 240, 236), shirt=(240, 240, 236), tie=(42, 78, 150),
        trouser=(58, 62, 78), shoe=(30, 30, 34), cuff=(240, 240, 236),
        teen=0.90),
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
    headH = 0.216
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
        sh = (0.5 + sx * hw * 0.78, shY + 0.052)
        el = _joint(sh, sx * a_ang, upper)
        wr = _joint(el, sx * (a_ang + e_ang), fore_)
        out.append((sh, el, armW, jack))
        out.append((el, wr, armW * 0.88, jack))
        return wr

    wristR = arm_segs("R", pose["armR"], pose["elbowR"], arms)
    wristL = arm_segs("L", pose["armL"], pose["elbowL"], arms)
    _caps(pen, arms)
    for wr in (wristL, wristR):
        pen.ell(wr[0], wr[1] + 0.014, 0.028, 0.032, skin)      # হাত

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
    body = [nb]
    body += ST.qbez(nb, (0.5 - 0.100, shY - 0.012), (tl, shY + 0.062), 16)[1:]
    body += [(tl - 0.002, shY + 0.150), (wl, hipY - 0.055), (wl, hipY + 0.008),
             (wr_, hipY + 0.008), (wr_, hipY - 0.055), (tr + 0.002, shY + 0.150)]
    body += ST.qbez((tr, shY + 0.062), (0.5 + 0.100, shY - 0.012), nb2, 16)[::-1][:-1]
    pen.poly(body, jack)

    # ---- শার্টের V + টাই + কলার
    pen.poly([(0.5 - 0.050, shY - 0.004), (0.5 + 0.050, shY - 0.004),
              (0.5, shY + 0.098)], sp["shirt"], lw=False)
    if sp.get("tie"):
        pen.poly([(0.5 - 0.021, shY + 0.004), (0.5 + 0.021, shY + 0.004),
                  (0.5 + 0.026, shY + 0.105), (0.5, shY + 0.140),
                  (0.5 - 0.026, shY + 0.105)], sp["tie"], lw=False)
    pen.poly([(0.5 - 0.070, shY - 0.018), (0.5 - 0.012, shY - 0.016),
              (0.5 - 0.044, shY + 0.060)], sp["jacket"], lw=False)
    pen.poly([(0.5 + 0.070, shY - 0.018), (0.5 + 0.012, shY - 0.016),
              (0.5 + 0.044, shY + 0.060)], sp["jacket"], lw=False)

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
