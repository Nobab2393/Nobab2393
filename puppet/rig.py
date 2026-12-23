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
    headw=0.196,          # মাথার প্রস্থ (উচ্চতা ≈ ×1.07)
    headh=0.200,
    neck=0.238,           # গলার পিন (কলার)
    chin=0.170,           # চিবুক
    sh=0.250,             # কাঁধের রেখা
    waist=0.385,
    hip=0.468,
    hw=0.114,             # কাঁধের অর্ধ-প্রস্থ
    waistw=0.099,
    hipw=0.109,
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
def _pin(pen, xy, r=None, col=(150, 118, 92)):
    """ছোট, নরম জয়েন্ট-বিন্দু — বড় বোল্ট নয়।"""
    r = r or B["pin"] * 0.55
    pen.ell(xy[0], xy[1], r, r, col, lw=False)
    pen.ell(xy[0], xy[1], r * 0.46, r * 0.46, mix(col, (255, 250, 240), 0.45), lw=False)


def taper(pen, a, b, wa, wb, col, lw=False):
    """a→b সরু-চওড়া নল (wa at a, wb at b) — গোল মাথা, নরম কিনারা।"""
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy) or 1e-6
    th = math.atan2(dy, dx)
    ra, rb = wa / 2.0, wb / 2.0
    pts = []
    for k in range(9):
        ang = th + math.pi / 2 + math.pi * k / 8
        pts.append((ax + ra * math.cos(ang), ay + ra * math.sin(ang)))
    for k in range(9):
        ang = th - math.pi / 2 + math.pi * k / 8
        pts.append((bx + rb * math.cos(ang), by + rb * math.sin(ang)))
    pen.poly(pts, col, lw=lw)


def limb_chain(pen, segs, balls=(), ink=0.0034):
    """একটা হাত/পা — আগে সব কালি, পরে সব রঙ, মাঝে জয়েন্টের গোল;
    তাই জয়েন্টে রেখা কেটে যায় না, নলটা একটানা নরম লাগে।"""
    for a, b, wa, wb, c in segs:
        taper(pen, a, b, wa + 2 * ink, wb + 2 * ink, INK)
    for p, r, c in balls:
        pen.ell(p[0], p[1], r + ink, r + ink, INK, lw=False)
    for a, b, wa, wb, c in segs:
        taper(pen, a, b, wa, wb, c)
    for p, r, c in balls:
        pen.ell(p[0], p[1], r, r, c, lw=False)


def crease(pen, p, a, b, w, col, k=0.42):
    """জয়েন্টে খুব হালকা ভাঁজ-রেখা — বোঝা যায়, কিন্তু পিনের মতো লাগে না।"""
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L, dx / L
    r = w * k
    pen.line([(p[0] - nx * r, p[1] - ny * r), (p[0] + nx * r, p[1] + ny * r)],
             mix(col, INK, 0.30), w=max(2, int(pen.s(0.0030))))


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
    # নিচের কিনারা গোল — torso আর প্যান্টের মাঝে নরম
    bot = []
    for i in range(9):
        u = -1.0 + 2.0 * i / 8
        cx = hips[0] + math.sin(up) * 0.004
        cy = hips[1] - 0.006 - (1 - u * u) * 0.014
        bot.append((cx + u * B["hipw"] * vw * 0.995 * perp[0],
                    cy + u * B["hipw"] * vw * 0.995 * perp[1] * 0.30))
    body = ptsL + bot + ptsR[::-1] + top[::-1]
    pen.poly(body, sp["jacket"])
    # হেমের হালকা ছায়া
    pen.poly([(bot[0][0] + 0.004, bot[0][1] - 0.020),
              (bot[-1][0] - 0.004, bot[-1][1] - 0.020),
              bot[-1], bot[0]], mix(sp["jacket"], INK, 0.10), lw=False)

    # ---- sash (কাঁধ থেকে উল্টো কোমর)
    if view == "back":
        pen.line([(sh[0], sh[1] + 0.05), (hips[0], hips[1] - 0.02)],
                 mix(sp["jacket"], INK, 0.12), w=pen.s(0.004))
        return
    if sp.get("sash"):
        def frame(u, t):          # torso-র নিজের ফ্রেমে (u = বাঁ-ডান, t = ওপর-নিচ)
            w = B["hw"] + (B["hipw"] - B["hw"]) * t ** 1.6
            cx = sh[0] + math.sin(up) * t * (B["hip"] - B["sh"])
            cy = sh[1] + math.cos(up) * t * (B["hip"] - B["sh"])
            return (cx + u * w * perp[0], cy + u * w * perp[1] * 0.30)
        a0 = frame(-0.40, 0.06)
        a1 = frame(0.34, 0.80)
        bw = 0.028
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

    pen.rrect(J["hipC"][0] - B["hipw"] * 0.93, J["hipC"][1] - 0.034,
              J["hipC"][0] + B["hipw"] * 0.93, J["hipC"][1] + 0.030, 0.018,
              sp["trouser"])

    # ---- পা ও হাত: একটানা নল + গোল জয়েন্ট
    def leg(side, shade):
        tr = mix(sp["trouser"], INK, shade) if shade else sp["trouser"]
        sh_co = mix(sp["shoe"], INK, shade) if shade else sp["shoe"]
        segs = [(J["hip" + side], J["knee" + side], B["legw"] * 1.04, B["legw"] * 0.92, tr),
                (J["knee" + side], J["ank" + side], B["shinw"] * 1.06, B["shinw"] * 0.78, tr)]
        balls = [(J["knee" + side], B["shinw"] * 0.62, tr)]
        limb_chain(pen, segs, balls)
        # জুতা
        taper(pen, J["ank" + side], J["toe" + side], B["footw"] + 0.0068,
              B["footw"] * 0.84 + 0.0068, INK)
        taper(pen, J["ank" + side], J["toe" + side], B["footw"], B["footw"] * 0.84, sh_co)
        crease(pen, J["knee" + side], J["hip" + side], J["ank" + side],
               B["shinw"], tr, 0.50)

    def arm(side, shade):
        sl = sleeve_col(sp)
        sk = sp["skin"]
        if shade:
            sl, sk = mix(sl, INK, shade), mix(sk, INK, shade)
        cu = mix(sp["cuff"], INK, shade) if shade else sp["cuff"]
        cuff_a = _off(J["wr" + side], J["elb" + side], 0.016)
        segs = [(_off(J["sh" + side], J["elb" + side], 0.010), J["elb" + side],
                 B["armw"] * 1.12, B["armw"] * 0.96, sl),
                (J["elb" + side], J["wr" + side], B["forw"] * 1.06, B["forw"] * 0.86, sl)]
        balls = [(J["elb" + side], B["forw"] * 0.60, sl)]
        limb_chain(pen, segs, balls)
        limb_chain(pen, [(cuff_a, J["wr" + side], B["forw"] * 0.92, B["forw"] * 0.90, cu)])
        limb_chain(pen, [(J["wr" + side], J["hand" + side],
                          B["handw"] * 0.86, B["handw"] * 0.66, sk)],
                   [(J["wr" + side], B["handw"] * 0.40, sk)])
        crease(pen, J["elb" + side], J["sh" + side], J["wr" + side], B["forw"], sl, 0.46)

    leg("R", 0.16)
    arm("R", 0.16)

    # ---- torso
    _torso(pen, J, sp, vw, view)

    leg("L", 0.0)
    arm("L", 0.0)


    # ---- গলার নল (কলার থেকে চিবুক পর্যন্ত) — নিচে মোটা, ওপরে সরু
    nk = J["neck"]
    limb_chain(pen, [((nk[0], nk[1] + 0.012), (J["chin"][0], J["chin"][1] + 0.016),
                      0.060, 0.048, sp["skin"])])

    # ---- মাথা
    if view == "back":
        hw_px = int(B["headh"] * W)
        hb = head_back(name, hw_px)
        im.alpha_composite(hb, (int(J["chin"][0] * W + pen.off[0] - hb.width / 2),
                                int(J["chin"][1] * W + pen.off[1] - hb.height)))
    else:
        _head(im, pen, name, J, blink, look, mouth, smile, view)

    # ---- জয়েন্টের ছোট বিন্দু (নরম, চোখে লাগে না)
    for k in ("hipL", "hipR", "kneeL", "kneeR", "elbL", "elbR", "ankL", "ankR"):
        _pin(pen, J[k])
    _pin(pen, J["neck"], 0.0060)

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
