"""ম্যারিওনেট রিগ — আলাদা আলাদা কাটা অঙ্গ, প্রতিটা জয়েন্টে দৃশ্যমান পিন।

কাগজের পুতুলের মতো: মাথা, torso, দুই উরু, দুই হাঁটু-নলা, দুই হাতের উপরের ও নিচের
অংশ — সব আলাদা টুকরো, আর প্রতিটা জয়েন্টে একটা গোল পিন (ব্র্যাড)। পোজ দিই শুধু
কোণ দিয়ে; হাড়ের দৈর্ঘ্য বদলায় না, তাই কোন পোজেই জয়েন্ট ফাঁক হয় না।

    from rig import draw
    im = draw("arif", 900, dict(aL=62, eL=58, hL=16, kL=-8), blink=0.0)

একক: শরীরের উচ্চতা = ১.০। y উপরে ০ (মাথার চূড়া) থেকে নিচে ১ (পায়ের তলা)।
কোণ: ডিগ্রি, ০ = সোজা নিচে, ধনাত্মক = স্ক্রিনের ডানে।
"""

import math
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
import style as ST          # noqa: E402
import cast as FC           # noqa: E402

INK = ST.INK
CREAM = (250, 247, 238)

# ------------------------------------------------------------------ মাপ (একক = শরীরের উচ্চতা)
B = dict(
    headw=0.190,          # মাথার প্রস্থ (উচ্চতা ≈ ×1.07)
    headh=0.200,
    neck=0.238,           # গলার পিন (কলার)
    chin=0.170,           # চিবুক
    sh=0.250,             # কাঁধের রেখা
    waist=0.385,
    hip=0.468,
    hw=0.113,             # কাঁধের অর্ধ-প্রস্থ
    waistw=0.104,
    hipw=0.112,
    upper=0.170, fore=0.150, hand=0.056,
    thigh=0.232, shin=0.232, foot=0.052,
    armw=0.048, forw=0.042, handw=0.056,
    legw=0.074, shinw=0.062, footw=0.070,
    pin=0.0150,            # পিনের ব্যাসার্ধ
)

POSE = dict(lean=0.0, neck=0.0,          # torso ঢাল, মাথার কোণ
            aL=9.0, aR=9.0, eL=7.0, eR=7.0,   # কাঁধ, কনুই
            hL=4.0, hR=4.0, kL=-3.0, kR=-3.0,  # কোমর, হাঁটু
            fL=0.0, fR=0.0)                    # গোড়ালি


def mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def _pt(p, ang, L):
    a = math.radians(ang)
    return (p[0] + L * math.sin(a), p[1] + L * math.cos(a))


def fk(pose):
    """ফরওয়ার্ড কাইনেমেটিক্স — সব জয়েন্টের বিন্দু।"""
    p = dict(POSE, **pose)
    lean = p["lean"]
    hipC = (0.5, B["hip"])
    # torso: কোমর থেকে গলা পর্যন্ত
    up = math.radians(lean)
    torso_len = B["hip"] - B["sh"]
    perp = (math.cos(up), math.sin(up))
    ntop = (hipC[0] + math.sin(up) * torso_len, hipC[1] - math.cos(up) * torso_len)
    waistC = (hipC[0] + math.sin(up) * (B["hip"] - B["waist"]),
              hipC[1] - math.cos(up) * (B["hip"] - B["waist"]))
    shC = ntop
    neck = (ntop[0] + math.sin(up) * (B["sh"] - B["neck"]),
            ntop[1] - math.cos(up) * (B["sh"] - B["neck"]))
    J = dict(hipC=hipC, waistC=waistC, shC=shC, neck=neck, perp=perp, lean=lean)

    for side, sg in (("L", -1.0), ("R", 1.0)):
        shp = (shC[0] + sg * B["hw"] * perp[0] * 1.06,
               shC[1] + sg * B["hw"] * perp[1] * 1.06)
        elb = _pt(shp, p["a" + side], B["upper"])
        wr = _pt(elb, p["a" + side] + p["e" + side], B["fore"])
        hand = _pt(wr, p["a" + side] + p["e" + side] * 0.85, B["hand"])
        hipj = (hipC[0] + sg * B["hipw"] * 0.52, hipC[1])
        knee = _pt(hipj, p["h" + side], B["thigh"])
        ank = _pt(knee, p["h" + side] + p["k" + side], B["shin"])
        sg2 = -1.0 if side == "L" else 1.0
        toe = _pt(ank, p["h" + side] + p["k" + side] + p["f" + side] * sg2 * 0 + 88 * sg2,
                  B["foot"])
        J.update({"sh" + side: shp, "elb" + side: elb, "wr" + side: wr,
                  "hand" + side: hand, "hip" + side: hipj, "knee" + side: knee,
                  "ank" + side: ank, "toe" + side: toe})
    # মাথা: চিবুকই ভরকেন্দ্র — গলার পিনের ঠিক ওপরে
    na = math.radians(lean + p["neck"])
    J["chin"] = (neck[0] + math.sin(na) * (B["neck"] - B["chin"]),
                 neck[1] - math.cos(na) * (B["neck"] - B["chin"]))
    J["headc"] = (J["chin"][0], J["chin"][1] - B["headw"] * 0.535)
    J["headang"] = p["neck"] + lean * 0.35
    return J


# ------------------------------------------------------------------ আঁকা
def _pin(pen, xy, r=None, col=(168, 132, 100)):
    r = r or B["pin"]
    pen.ell(xy[0], xy[1], r, r, col)
    pen.ell(xy[0], xy[1], r * 0.34, r * 0.34, (244, 236, 222), lw=False)


def _torso(pen, J, sp, vw=1.0, view="front"):
    lx = J["lean"]
    up = math.radians(lx)
    perp = J["perp"]
    def prof(y, w):            # torso-র পাশ
        t = (y - B["sh"]) / (B["hip"] - B["sh"])
        return w
    hips = J["hipC"]
    sh = J["shC"]
    ptsL, ptsR = [], []
    for i in range(9):
        t = i / 8.0
        y = B["sh"] + t * (B["hip"] - B["sh"])
        w = (B["hw"] + (B["hipw"] - B["hw"]) * t ** 1.6) * vw
        if t < 0.35:                                  # কোমরে সরু
            w -= (B["hw"] - B["waistw"]) * math.sin(t / 0.35 * math.pi) * 0.55
        cx = sh[0] + math.sin(up) * (y - B["sh"])
        cy = sh[1] + math.cos(up) * (y - B["sh"])
        wl_, wr_ = w, w
        if view == "34":                 # ৩∕৪ মোড় — এক পাশ সরু, এক পাশ চওড়া
            wl_, wr_ = w * 0.86, w * 1.10
        ptsL.append((cx - wl_ * perp[0], cy - wl_ * perp[1] * 0.30))
        ptsR.append((cx + wr_ * perp[0], cy + wr_ * perp[1] * 0.30))
    # কাঁধের গোল অংশ
    top = []
    for i in range(7):
        a = math.pi * i / 6
        top.append((sh[0] - math.cos(a) * B["hw"] * vw, sh[1] - math.sin(a) * 0.020))
    body = ptsL + ptsR[::-1] + top[::-1]
    pen.poly(body, sp["jacket"])

    # ---- sash (কাঁধ থেকে উল্টো কোমর)
    if view == "back":
        pen.line([(sh[0], sh[1] + 0.05), (hips[0], hips[1] - 0.02)],
                 mix(sp["jacket"], INK, 0.12), w=pen.s(0.004))
        return
    if sp.get("sash"):
        w0 = B["hw"] * 0.92
        a0 = (sh[0] - w0 * 0.42, sh[1] + 0.026)
        a1 = (hips[0] + B["hipw"] * 0.42, B["hip"] - 0.048)
        bw = 0.034
        dx, dy = a1[0] - a0[0], a1[1] - a0[1]
        L = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / L * bw, dx / L * bw
        pen.poly([(a0[0] - nx, a0[1] - ny), (a0[0] + nx, a0[1] + ny),
                  (a1[0] + nx, a1[1] + ny), (a1[0] - nx, a1[1] - ny)],
                 sp["sash"], lw=False)

    # ---- খোলা গলা (V) + কলার
    nk = J["neck"]
    pen.poly([(nk[0] - 0.036, nk[1] - 0.010), (nk[0] + 0.036, nk[1] - 0.010),
              (nk[0], nk[1] + 0.070)], sp["skin"], lw=False)
    pen.rrect(nk[0] - 0.030, nk[1] - 0.028, nk[0] + 0.030, nk[1] + 0.006, 0.010,
              sp["cuff"])
def _off(a, b, t):
    """a থেকে b-র দিকে t সরানো বিন্দু — হাতার ক্যাপ যেন কাঁধের ওপরে না ওঠে।"""
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1.0
    return (a[0] + dx / L * t, a[1] + dy / L * t)


def sleeve_col(sp):
    return mix(sp["jacket"], (150, 128, 104), 0.16)


def _limb(pen, a, b, w, col, shade=0.0):
    c = mix(col, INK, shade) if shade else col
    FC._cap(pen, a, b, w, c)


def _head(im, pen, name, J, blink, look, mouth, smile, view="front"):
    hw_px = int(B["headw"] * pen.W)
    W = pen.W
    if view in ("34", "side"):
        look = (0.95 if view == "side" else 0.62, look[1])
    head = FC.head_png(name, hw_px, blink=blink, look=look, mouth=mouth, smile=smile)
    # চিবুক = ছবির নিচের কিনারা; গলার পিনে বসাই
    hx = J["chin"][0] * W + pen.off[0] - head.width / 2
    hy = J["chin"][1] * W + pen.off[1] - head.height
    ang = -J["headang"]
    if abs(ang) > 0.4:
        piv = (head.width / 2, head.height * 0.94)
        head = head.rotate(ang, resample=Image.BICUBIC, center=piv)
        hx, hy = (J["chin"][0] * W + pen.off[0] - piv[0],
                  J["chin"][1] * W + pen.off[1] - piv[1])
    im.alpha_composite(head, (int(hx), int(hy)))


def head_back(name, hpix):
    """পেছন থেকে মাথা — চুলে ঢাকা, মুখ নেই।"""
    sp = dict(FC.CAST[name])
    W = hpix / (2 * ST.HEAD_RX)
    S = 3
    cw, chh = int(W * 1.4 * S), int(W * 1.9 * S)
    im = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pen = ST.Pen(d, W, S, off=(cw / 2 - 0.5 * W * S, chh * 0.52 - ST.HEAD_CY * W * S))
    cx, cy = 0.5, ST.HEAD_CY
    rx, ry = ST.HEAD_RX, ST.HEAD_RY
    for sx in (-1, 1):          # কান
        pen.ell(cx + sx * (rx - 0.020), cy + 0.048, 0.056, 0.072, sp["skin"])
    pen.poly(ST.head_pts(cx, cy), sp["skin"])
    if sp.get("hair_style") != "bald":
        hair = sp["hair"]
        lim = cy + 0.108
        sil = ST.head_pts(cx, cy - 0.004, rx + 0.006, ry + 0.006, pts=200)
        arc = [(x, y) for (x, y) in sil if y <= lim + 0.030 * math.cos(
            math.pi * (x - cx) / (rx * 1.8))]
        arc.sort(key=lambda q: q[0])
        if len(arc) > 4:
            cap = arc + [(cx + (x - cx) * 1.0, lim + 0.030 * math.cos(
                math.pi * (x - cx) / (rx * 1.8))) for (x, _y) in reversed(arc)]
            pen.poly(cap, hair)
    bb = im.split()[3].getbbox()
    out = im.crop(bb) if bb else im
    return out.resize((max(2, out.width // S), max(2, out.height // S)), Image.LANCZOS)


def draw(name, Hpx, pose=None, blink=0.0, look=(0.0, 0.0), mouth=0.0, smile=0.35,
         ground=True, skeleton=False, shadow=True, want_map=False,
         view="front"):
    """একটা পুতুল — RGBA ছবি ফেরত।"""
    sp = dict(FC.CAST[name])
    J = fk(pose or {})
    # মাটিতে পা — সবচেয়ে নিচের বিন্দু
    low = max(J["toeL"][1], J["toeR"][1], J["ankL"][1], J["ankR"][1])
    SS = 2                       # সুপারস্যাম্পল
    W = Hpx * SS                 # ১ একক = W পিক্সেল
    im = Image.new("RGBA", (int(W * 1.22), int(W * 1.12)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    oy = 0.05 * W + (1.0 - low) * W if ground else 0.06 * W
    pen = ST.Pen(d, W, 1, off=(im.width / 2 - 0.5 * W, oy))
    vw = {"front": 1.0, "34": 0.80, "side": 0.62, "back": 0.95}.get(view, 1.0)
    if shadow:
        gx = J["hipC"][0] * W + pen.off[0]
        gy = 1.0 * W + oy
        d.ellipse([gx - 0.20 * W, gy - 0.030 * W, gx + 0.20 * W, gy + 0.022 * W],
                  fill=(228, 216, 198, 255))

    pen.rrect(J["hipC"][0] - B["hipw"] * 0.99, J["hipC"][1] - 0.040,
              J["hipC"][0] + B["hipw"] * 0.99, J["hipC"][1] + 0.026, 0.016,
              sp["trouser"])

    # ---- পেছনের পা ও হাত (একটু গাঢ় = গভীরতা)
    _limb(pen, J["hipR"], J["kneeR"], B["legw"], sp["trouser"], 0.16)
    _limb(pen, J["kneeR"], J["ankR"], B["shinw"], sp["trouser"], 0.16)
    _limb(pen, J["ankR"], J["toeR"], B["footw"], sp["shoe"], 0.16)
    _limb(pen, _off(J["shR"], J["elbR"], 0.012), J["elbR"], B["armw"],
          sleeve_col(sp), 0.16)
    _limb(pen, J["elbR"], J["wrR"], B["forw"], sleeve_col(sp), 0.16)
    _limb(pen, J["wrR"], J["handR"], B["handw"] * 0.82, mix(sp["skin"], INK, 0.16))

    # ---- torso
    _torso(pen, J, sp, vw, view)

    # ---- সামনের পা ও হাত
    _limb(pen, J["hipL"], J["kneeL"], B["legw"], sp["trouser"])
    _limb(pen, J["kneeL"], J["ankL"], B["shinw"], sp["trouser"])
    _limb(pen, J["ankL"], J["toeL"], B["footw"], sp["shoe"])
    _limb(pen, _off(J["shL"], J["elbL"], 0.012), J["elbL"], B["armw"], sleeve_col(sp))
    _limb(pen, J["elbL"], J["wrL"], B["forw"], sleeve_col(sp))
    _limb(pen, J["wrL"], J["handL"], B["handw"] * 0.82, sp["skin"])

    for w_ in (J["wrL"], J["wrR"]):
        pen.ell(w_[0], w_[1], B["forw"] * 0.52, B["forw"] * 0.52, sp["cuff"])

    # ---- গলার নল (কলার থেকে চিবুক পর্যন্ত)
    nk = J["neck"]
    _limb(pen, (nk[0], nk[1] + 0.010), (J["chin"][0], J["chin"][1] + 0.014),
          0.052, sp["skin"])

    # ---- মাথা
    if view == "back":
        hw_px = int(B["headh"] * W)
        hb = head_back(name, hw_px)
        im.alpha_composite(hb, (int(J["chin"][0] * W + pen.off[0] - hb.width / 2),
                                int(J["chin"][1] * W + pen.off[1] - hb.height)))
    else:
        _head(im, pen, name, J, blink, look, mouth, smile, view)

    # ---- জয়েন্টের পিন (সব কিছুর ওপরে)
    for k in ("hipL", "hipR", "kneeL", "kneeR"):
        _pin(pen, J[k], B["pin"] * 1.12)
    for k in ("shL", "shR"):
        _pin(pen, J[k], B["pin"] * 1.05)
    for k in ("elbL", "elbR", "wrL", "wrR", "ankL", "ankR"):
        _pin(pen, J[k], B["pin"] * 0.86)
    _pin(pen, J["neck"], B["pin"] * 0.92)

    if skeleton:
        bones = [("neck", "hipC"), ("shL", "shR"), ("shL", "elbL"), ("elbL", "wrL"),
                 ("shR", "elbR"), ("elbR", "wrR"), ("hipL", "kneeL"), ("kneeL", "ankL"),
                 ("hipR", "kneeR"), ("kneeR", "ankR")]
        for a, b in bones:
            pen.line([J[a], J[b]], (30, 120, 150), w=max(3, int(pen.s(0.004))))
        for k, v in list(J.items()):
            if isinstance(v, tuple) and k not in ("perp",):
                pen.ell(v[0], v[1], 0.006, 0.006, (222, 60, 50), lw=False)

    bb = im.split()[3].getbbox()
    out = im.crop(bb) if bb else im
    out = out.resize((max(2, out.width // SS), max(2, out.height // SS)), Image.LANCZOS)
    if want_map:
        ox, oyy = pen.off
        def tmap(u):
            return ((ox + u[0] * W - bb[0]) / SS, (oyy + u[1] * W - bb[1]) / SS)
        return out, tmap, J
    return out


# ------------------------------------------------------------------ পোজ
P = dict(
    stand={},
    walk1=dict(aL=-26, aR=28, eL=14, eR=20, hL=24, hR=-14, kL=-30, kR=-4,
               lean=3, neck=-2, fL=-6, fR=10),
    walk2=dict(aL=28, aR=-26, eL=20, eR=14, hL=-14, hR=24, kL=-4, kR=-30,
               lean=3, neck=-2, fL=10, fR=-6),
    wave=dict(aL=18, eL=10, aR=142, eR=34, hL=6, hR=-4, kL=-6, kR=-2, neck=-5),
    crouch=dict(lean=16, neck=-10, aL=34, eL=42, aR=30, eR=40,
                hL=42, kL=-86, hR=38, kR=-82, fL=34, fR=32),
    sit=dict(lean=-6, neck=4, aL=30, eL=64, aR=26, eR=60,
             hL=84, kL=-84, hR=80, kR=-80, fL=16, fR=14),
    run=dict(aL=-56, aR=64, eL=70, eR=74, hL=46, hR=-40, kL=-86, kR=-16,
             lean=12, neck=-8, fL=-10, fR=16),
    reach=dict(aL=16, eL=12, aR=96, eR=6, hL=8, hR=-6, kL=-4, kR=-2, neck=-8, lean=-2),
)
