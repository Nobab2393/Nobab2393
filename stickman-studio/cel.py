"""cel.py — 2D cel-shaded character rig (flat fills, bold outline, ONE hard shadow).

    import cel
    ch = cel.CHAR["sam"]
    pose = cel.pose(breath=0.5, blink=0.0, mouth=("AA", 0.8), arm_r=(60, -30))
    cel.draw(img, ch, x=540, ground=1500, scale=1.0, pose=pose)
"""

import math

from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
OUT = (26, 22, 30)          # আউটলাইন
LIGHT = (-1.0, -1.25)       # শ্যাডোর দিক (উপর-বাঁ দিক থেকে আলো)


def _darker(c, k=0.74):
    return tuple(int(v * k) for v in c[:3])


def _shade(d, pts, fill, ow=8, shift=(7, 9)):
    """একটা হালকা-শ্যাডো পলিগন: ফুল শ্যাডো রঙে, তারপর আলোর দিকে সরানো বেস রঙ।"""
    d.polygon(pts, fill=fill, outline=OUT, width=ow)
    d.polygon([(x - shift[0], y - shift[1]) for x, y in pts], fill=fill)


def poly_shaded(d, pts, base, ow=8, shift=(7, 9), shadow=True):
    if shadow:
        _shade(d, pts, _darker(base), ow, shift)
    d.polygon(pts, fill=base, outline=OUT, width=ow)


def ellipse_shaded(d, box, base, ow=8, shift=(7, 9), shadow=True):
    if shadow:
        d.ellipse(box, fill=_darker(base), outline=OUT, width=ow)
        d.ellipse([box[0] - shift[0], box[1] - shift[1],
                   box[2] - shift[0], box[3] - shift[1]], fill=base)
    d.ellipse(box, fill=base, outline=OUT, width=ow)


def capsule(d, p0, p1, w, base, ow=8, shadow=True, shift=(6, 8)):
    """গোল প্রান্তের মোটা ডোরা — জয়েন্টে রিং পড়ে না।"""
    x0, y0 = p0
    x1, y1 = p1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L, dx / L
    r = w / 2.0
    pts = [(x0 + nx * r, y0 + ny * r), (x1 + nx * r, y1 + ny * r),
           (x1 - nx * r, y1 - ny * r), (x0 - nx * r, y0 - ny * r)]
    caps = [((x0, y0), r), ((x1, y1), r)]
    if shadow:
        d.polygon(pts, fill=_darker(base))
        for (c, rr) in caps:
            d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=_darker(base))
        pts2 = [(x - shift[0], y - shift[1]) for x, y in pts]
        d.polygon(pts2, fill=base)
        for (c, rr) in caps:
            d.ellipse([c[0] - rr - shift[0], c[1] - rr - shift[1],
                       c[0] + rr - shift[0], c[1] + rr - shift[1]], fill=base)
    d.polygon(pts, fill=base, outline=OUT, width=ow)
    for (c, rr) in caps:
        d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=base)



def hand(d, wr, ang_deg, s, skin, ow, fist=0.0, spread=1.0):
    """তালু + ৪ আঙুল + বুড়ো আঙুল (fist=0 খোলা, 1 মুঠি)।"""
    r = 19 * s
    ellipse_shaded(d, [wr[0] - r, wr[1] - r, wr[0] + r, wr[1] + r], skin,
                   ow=ow, shift=(3 * s, 4 * s))
    base = math.radians(ang_deg)
    root = (wr[0] + math.cos(base) * r * 0.55, wr[1] + math.sin(base) * r * 0.55)
    for off in (-26, -9, 8, 24):
        a = base + math.radians(off * spread * (1.0 - 0.30 * fist))
        L = (23 - 7 * fist) * s
        tip = (root[0] + math.cos(a) * L, root[1] + math.sin(a) * L)
        capsule(d, root, tip, max(6, (13 - 2.6 * fist) * s), skin,
                ow=max(2, int(3.4 * s)), shadow=False)
    ta = base + math.radians(-72 + 26 * fist)
    tb = (wr[0] + math.cos(base - math.radians(46)) * r * 0.72,
          wr[1] + math.sin(base - math.radians(46)) * r * 0.72)
    capsule(d, tb, (tb[0] + math.cos(ta) * (26 - 6 * fist) * s,
                    tb[1] + math.sin(ta) * (26 - 6 * fist) * s),
            max(7, 14 * s), skin, ow=max(2, int(3.6 * s)), shadow=False)


# ------------------------------------------------------------------ চরিত্র
CHAR = {
    "sam": dict(skin=(236, 198, 168), hair=(38, 34, 46), shirt=(236, 108, 92),
                pant=(58, 74, 108), shoe=(44, 40, 52), style="short"),
    "nila": dict(skin=(240, 206, 178), hair=(58, 40, 52), shirt=(96, 168, 216),
                 pant=(70, 62, 88), shoe=(46, 42, 54), style="long"),
}


def pose(**kw):
    p = dict(x=540, ground=1500, scale=1.0, breath=0.0, sway=0.0, tilt=0.0, turn=0.0,
             eyes=1.0, brow=0.0, mouth=0.0, mshape="closed", lean=0.0,
             arm_l=(10, 8), arm_r=(-10, 8), step=0.0, head_drop=0.0, jaw=0.0, head=1.0,
             fist_l=0.0, fist_r=0.0, ankle_l=0.0, ankle_r=0.0, rot=0.0,
             crouch=0.0, sweat=0.0, sweat_ph=0.0, blood=0.0)
    p.update(kw)
    return p


LAST = {}


def _ik(hip, tgt, l1, l2, sign=1.0):
    """দুই-হাড়ের IK: নিতম্ব ও গোড়ালি থেকে হাঁটুর অবস্থান।"""
    dx, dy = tgt[0] - hip[0], tgt[1] - hip[1]
    dist = math.hypot(dx, dy)
    dist = max(abs(l1 - l2) + 1e-3, min(l1 + l2 - 1e-3, dist))
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    ux, uy = dx / (dist or 1), dy / (dist or 1)
    mx, my = hip[0] + ux * a, hip[1] + uy * a
    return (mx - uy * h * sign, my + ux * h * sign)


def draw(im, ch, **kw):
    p = pose(**kw)
    s = p["scale"]
    x = p["x"] + p["sway"] * s
    g = p["ground"]
    # মাপ
    hr = 104 * s * p["head"]            # মাথার ব্যাসার্ধ
    neck = 20 * s
    torso_h = 250 * s
    hip_w = 96 * s
    sh_y = g - (torso_h + neck + 2 * hr)          # কাঁধের উচ্চতা
    br = p["breath"] * 7 * s                       # শ্বাসে কাঁধ ওঠে
    sh_y -= br
    hip_y = sh_y + torso_h
    drop = p["crouch"] * 150 * s              # কুঁকড়ে বসা
    if drop:
        sh_y += drop
        hip_y += drop
    head_y = sh_y - neck - hr + p["head_drop"] * s

    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)

    # ---------------- কেপ
    if ch.get("cape"):
        cc = ch["cape"]
        fl = p["sway"] * 0.6
        cape_pts = [(x - hip_w * 0.86, sh_y + 10 * s), (x - hip_w * 1.05, hip_y + 120 * s),
                    (x - hip_w * 0.9 + fl, g - 30 * s), (x + hip_w * 1.0 + fl, g - 26 * s),
                    (x + hip_w * 1.08, hip_y + 110 * s), (x + hip_w * 0.86, sh_y + 10 * s)]
        poly_shaded(d, cape_pts, cc, ow=max(5, int(8 * s)), shift=(10 * s, 12 * s))

    # ---------------- পা
    for sgn, ang, knee in ((-1, 6 + p["step"] * 12, 4), (1, -6 - p["step"] * 12, -4)):
        hx = x + sgn * hip_w * 0.32
        if p["crouch"] > 0.02:
            an = (hx + sgn * (34 + 46 * p["crouch"]) * s, g - 6 * s)
            kn = _ik((hx, hip_y), an, 118 * s, 112 * s, sign=sgn * -1.0)
        else:
            kn = (hx + math.sin(math.radians(ang)) * 118 * s, hip_y + math.cos(math.radians(ang)) * 118 * s)
            an = (kn[0] + math.sin(math.radians(knee)) * 112 * s, kn[1] + math.cos(math.radians(knee)) * 112 * s)
        capsule(d, (hx, hip_y), kn, 56 * s, ch["pant"], ow=max(4, int(7 * s)), shadow=False)
        capsule(d, kn, an, 46 * s, ch["pant"], ow=max(4, int(7 * s)), shift=(3 * s, 5 * s))
        sx = 26 * s
        ank = p["ankle_l"] if sgn < 0 else p["ankle_r"]
        pts = [(an[0] - sx * 0.8, an[1] - 8 * s), (an[0] + sx, an[1] - 4 * s),
               (an[0] + sx * 1.05, an[1] + 22 * s), (an[0] - sx * 0.9, an[1] + 22 * s)]
        if abs(ank) > 0.01:
            ca, sa = math.cos(math.radians(ank)), math.sin(math.radians(ank))
            pts = [(an[0] + (x - an[0]) * ca - (y - an[1]) * sa,
                    an[1] + (x - an[0]) * sa + (y - an[1]) * ca) for x, y in pts]
        poly_shaded(d, pts, ch["shoe"], ow=max(4, int(7 * s)), shift=(5 * s, 6 * s))

    # ---------------- গলা
    capsule(d, (x + p["turn"] * 8 * s, sh_y - 14 * s), (x + p["turn"] * 10 * s, head_y + hr * 0.6),
            34 * s, ch["skin"], ow=max(3, int(6 * s)), shadow=False)
    # ---------------- হাত
    for side, (ua, fa), sgn in (("l", p["arm_l"], -1), ("r", p["arm_r"], 1)):
        shx = x + sgn * hip_w * 0.78
        shy = sh_y + 40 * s
        # সাইড-মিরর: 양 ধনাত্মক কোণ = শরীর থেকে বাইরে
        el = (shx + sgn * math.sin(math.radians(ua)) * 96 * s,
              shy + math.cos(math.radians(ua)) * 96 * s)
        wr = (el[0] + sgn * math.sin(math.radians(ua + fa)) * 86 * s,
              el[1] + math.cos(math.radians(ua + fa)) * 86 * s)
        capsule(d, (shx, shy), el, 44 * s, ch["shirt"], ow=max(4, int(7 * s)), shadow=False)
        capsule(d, el, wr, 38 * s, ch["shirt"], ow=max(4, int(7 * s)), shadow=False)
        ang = math.degrees(math.atan2(wr[1] - el[1], wr[0] - el[0]))
        hand(d, wr, ang, s, ch["skin"], ow=max(3, int(6 * s)),
             fist=p["fist_l"] if side == "l" else p["fist_r"])
        LAST["wr_" + side] = wr

    # ---------------- পোশাক (টরসো)
    lean = p["lean"]
    top_l = (x - hip_w * 0.74 + math.sin(math.radians(lean)) * 8 * s, sh_y)
    top_r = (x + hip_w * 0.74 + math.sin(math.radians(lean)) * 8 * s, sh_y)
    bot_l = (x - hip_w * 0.62, hip_y + 8 * s)
    bot_r = (x + hip_w * 0.62, hip_y + 8 * s)
    poly_shaded(d, [top_l, top_r, bot_r, bot_l], ch["shirt"], ow=max(5, int(8 * s)),
                shift=(8 * s, 10 * s))
    # কলার + বোতাম (লাইন, সেল-শেড ডিটেইল)
    d.polygon([(x - 20 * s, sh_y + 6 * s), (x, sh_y + 40 * s), (x + 20 * s, sh_y + 6 * s)],
              fill=ch["skin"], outline=OUT, width=max(3, int(5 * s)))
    for i in range(2):
        cy = sh_y + (128 + i * 60) * s
        d.ellipse([x - 6 * s, cy - 6 * s, x + 6 * s, cy + 6 * s], fill=_darker(ch["shirt"], 0.6),
                  outline=OUT, width=max(2, int(3 * s)))
    # ---------------- গামছা / ওড়না (কাঁধের উপর তির্যক ব্যান্ড)
    if ch.get("scarf"):
        sw = 22 * s
        p0 = (x - hip_w * 0.86, sh_y + 26 * s)
        p1 = (x + hip_w * 0.30, hip_y + 10 * s)
        capsule(d, p0, p1, sw, ch["scarf"], ow=max(4, int(6 * s)), shadow=False)
        capsule(d, (p0[0] + 6 * s, p0[1] - 10 * s), (p0[0] + 34 * s, sh_y + 130 * s), sw * 0.8,
                ch["scarf"], ow=max(4, int(6 * s)), shadow=False)

    # ---------------- বুকে গ্লো-কোর
    if ch.get("core"):
        cr = 26 * s
        cx, cy = x, sh_y + 150 * s
        for rr, al in ((cr * 2.05, 55), (cr * 1.55, 95)):
            gl = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(gl).ellipse([cx - rr, cy - rr, cx + rr, cy + rr],
                                       fill=ch["core"] + (al,))
            lay.alpha_composite(gl.filter(ImageFilter.GaussianBlur(18 * s)))
        d = ImageDraw.Draw(lay)
        d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=ch["core"],
                  outline=OUT, width=max(4, int(6 * s)))
        d.ellipse([cx - cr * 0.55, cy - cr * 0.55, cx + cr * 0.55, cy + cr * 0.55],
                  fill=(255, 255, 255))

    # ---------------- মাথা
    hx = x + p["turn"] * 24 * s
    if ch.get("hood"):
        poly_shaded(d, [(hx - hr * 1.06, head_y + hr * 1.05), (hx - hr * 1.22, head_y - hr * 0.10),
                        (hx - hr * 0.96, head_y - hr * 0.95), (hx - hr * 0.34, head_y - hr * 1.26),
                        (hx + hr * 0.34, head_y - hr * 1.26), (hx + hr * 0.96, head_y - hr * 0.95),
                        (hx + hr * 1.22, head_y - hr * 0.10), (hx + hr * 1.06, head_y + hr * 1.05)],
                   ch["hood"], ow=max(5, int(8 * s)), shift=(10 * s, 12 * s))
    if ch["style"] == "long":
        poly_shaded(d, [(hx - hr * 0.90, head_y - hr * 0.24), (hx - hr * 0.86, head_y + hr * 1.02),
                        (hx - hr * 0.58, head_y + hr * 1.42), (hx - hr * 0.30, head_y + hr * 1.06),
                        (hx - hr * 0.16, head_y + hr * 0.72), (hx + hr * 0.16, head_y + hr * 0.72),
                        (hx + hr * 0.30, head_y + hr * 1.06), (hx + hr * 0.58, head_y + hr * 1.42),
                        (hx + hr * 0.86, head_y + hr * 1.02), (hx + hr * 0.90, head_y - hr * 0.24)],
                   ch["hair"], ow=max(5, int(8 * s)), shift=(9 * s, 11 * s))
    ellipse_shaded(d, [hx - hr, head_y - hr, hx + hr, head_y + hr], ch["skin"],
                   ow=max(5, int(9 * s)), shift=(9 * s, 11 * s))
    # চুল (ফ্ল্যাট ক্যাপ + এক শ্যাডো)
    if ch["style"] == "long":
        hair_pts = [(hx - hr * 1.05, head_y - hr * 0.06), (hx - hr * 1.0, head_y - hr * 0.62),
                    (hx - hr * 0.62, head_y - hr * 1.06), (hx, head_y - hr * 1.15),
                    (hx + hr * 0.62, head_y - hr * 1.06), (hx + hr * 1.0, head_y - hr * 0.62),
                    (hx + hr * 1.05, head_y - hr * 0.06), (hx + hr * 0.78, head_y - hr * 0.30),
                    (hx + hr * 0.30, head_y - hr * 0.46), (hx - hr * 0.34, head_y - hr * 0.44),
                    (hx - hr * 0.80, head_y - hr * 0.26)]
    else:
        hair_pts = [(hx - hr * 1.05, head_y - hr * 0.06), (hx - hr * 1.0, head_y - hr * 0.62),
                    (hx - hr * 0.62, head_y - hr * 1.06), (hx, head_y - hr * 1.15),
                    (hx + hr * 0.62, head_y - hr * 1.06), (hx + hr * 1.0, head_y - hr * 0.62),
                    (hx + hr * 1.05, head_y - hr * 0.06), (hx + hr * 0.78, head_y - hr * 0.30),
                    (hx + hr * 0.30, head_y - hr * 0.46), (hx - hr * 0.34, head_y - hr * 0.44),
                    (hx - hr * 0.80, head_y - hr * 0.26)]
    if ch.get("style") == "bun":
        bun = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(bun).ellipse([hx + hr * 0.44, head_y - hr * 1.10,
                                     hx + hr * 1.24, head_y - hr * 0.30],
                                    fill=ch["hair"] + (255,), outline=OUT, width=max(4, int(7 * s)))
        lay.alpha_composite(bun)
        d = ImageDraw.Draw(lay)
    if ch.get("hood"):
        hair_pts = [(hx - hr * 1.16, head_y - hr * 0.14), (hx - hr * 1.00, head_y - hr * 0.86),
                    (hx - hr * 0.40, head_y - hr * 1.28), (hx + hr * 0.40, head_y - hr * 1.28),
                    (hx + hr * 1.00, head_y - hr * 0.86), (hx + hr * 1.16, head_y - hr * 0.14),
                    (hx + hr * 0.80, head_y - hr * 0.26), (hx + hr * 0.46, head_y - hr * 0.74),
                    (hx + hr * 0.12, head_y - hr * 0.50), (hx - hr * 0.12, head_y - hr * 0.50),
                    (hx - hr * 0.46, head_y - hr * 0.74), (hx - hr * 0.80, head_y - hr * 0.26)]
        poly_shaded(d, hair_pts, ch["hood"], ow=max(5, int(8 * s)), shift=(8 * s, 10 * s))
        # হুডির ফিতা
        for sgn2 in (-1, 1):
            d.line([(x + sgn2 * 16 * s, sh_y + 26 * s), (x + sgn2 * 22 * s, sh_y + 130 * s)],
                   fill=_darker(ch["shirt"], 0.55), width=max(3, int(5 * s)))
    else:
        poly_shaded(d, hair_pts, ch["hair"], ow=max(5, int(8 * s)), shift=(8 * s, 10 * s))

    # ---------------- মুখ
    face(d, hx, head_y, hr, s, ch, p)
    if ch.get("beard"):
        bc = ch["beard"]
        # চিবুক ও চোয়াল (মুখের নিচে)
        d.polygon([(hx - hr * 0.80, head_y + hr * 0.62), (hx - hr * 0.58, head_y + hr * 1.02),
                   (hx - hr * 0.22, head_y + hr * 1.18), (hx + hr * 0.22, head_y + hr * 1.18),
                   (hx + hr * 0.58, head_y + hr * 1.02), (hx + hr * 0.80, head_y + hr * 0.62),
                   (hx + hr * 0.60, head_y + hr * 0.74), (hx, head_y + hr * 0.86),
                   (hx - hr * 0.60, head_y + hr * 0.74)],
                  fill=bc, outline=OUT, width=max(4, int(6 * s)))
        # গোঁফ (মুখের উপরে, ঠোঁট ঢাকে না)
        for sg in (-1, 1):
            d.polygon([(hx + sg * hr * 0.10, head_y + hr * 0.40),
                       (hx + sg * hr * 0.58, head_y + hr * 0.33),
                       (hx + sg * hr * 0.60, head_y + hr * 0.40),
                       (hx + sg * hr * 0.12, head_y + hr * 0.46)],
                      fill=bc, outline=OUT, width=max(3, int(5 * s)))

    # ---------------- গ্রাউন্ড শ্যাডো
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([x - 150 * s, g - 16 * s, x + 150 * s, g + 18 * s],
                               fill=(0, 0, 0, 70))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    if p["blood"] > 0.02:                       # রক্তের সরু ধারা
        bh = p["blood"]
        bx = hx + hr * 0.52
        d.line([(bx, head_y - hr * 0.62), (bx + 6 * s, head_y - hr * 0.10),
                (bx + 2 * s, head_y + hr * 0.34)],
               fill=(186, 26, 30), width=max(3, int((5 + 4 * bh) * s)))
        d.line([(hx + hr * 0.52, head_y + hr * 0.30), (hx + hr * 0.60, head_y + hr * 0.52)],
               fill=(206, 40, 40), width=max(3, int(5 * s)))
        if bh > 0.45:                            # নাক-ঠোঁটে রক্ত
            d.line([(hx + hr * 0.10, head_y + hr * 0.42), (hx + hr * 0.02, head_y + hr * 0.66)],
                   fill=(178, 24, 28), width=max(3, int(5 * s)))
            d.ellipse([hx + hr * 0.18 - 5 * s, head_y + hr * 0.66 - 4 * s,
                       hx + hr * 0.18 + 5 * s, head_y + hr * 0.66 + 5 * s], fill=(178, 24, 28))

    if p["sweat"] > 0.02:                       # ঘামের ফোঁটা
        n = int(2 + 3 * p["sweat"])
        for i in range(n):
            ph = p["sweat_ph"] + i * 1.7
            px = hx + math.sin(ph) * hr * 0.86
            py = head_y - hr * 0.42 + ((ph * 26) % (hr * 1.15))
            r = (5 + 3 * p["sweat"]) * s
            d.ellipse([px - r, py - r * 1.25, px + r, py + r * 1.25],
                      fill=(214, 238, 246), outline=OUT, width=max(2, int(2.6 * s)))
            d.polygon([(px - r * 0.7, py - r), (px, py - r * 2.1), (px + r * 0.7, py - r)],
                      fill=(214, 238, 246), outline=OUT, width=max(2, int(2.4 * s)))

    if abs(p["rot"]) > 0.01:
        lay = lay.rotate(p["rot"], center=(x, g), resample=Image.BICUBIC)
    im.alpha_composite(lay)
    return im


def face(d, hx, hy, hr, s, ch, p):
    mode = ch.get("face_mode")
    if mode == "web":                       # জাল-মুখোশ: সাদা লেন্স
        for i in range(5):
            yy = hy - hr * 0.7 + i * hr * 0.34
            d.line([(hx - hr * 0.95, yy), (hx, yy + hr * 0.12), (hx + hr * 0.95, yy)],
                   fill=(30, 26, 34), width=max(2, int(3 * s)))
        for i in range(-2, 3):
            d.line([(hx + i * hr * 0.42, hy - hr * 0.9), (hx + i * hr * 0.30, hy + hr * 0.9)],
                   fill=(30, 26, 34), width=max(2, int(3 * s)))
        for sgn in (-1, 1):
            cx = hx + sgn * hr * 0.36 + p["turn"] * 10 * s
            ey = hy + hr * 0.02
            ew = 31 * s
            eh = 23 * s * max(0.22, min(1.2, p["eyes"]))
            pts = [(cx - ew, ey + eh * 0.2), (cx - ew * 0.7, ey - eh),
                   (cx + ew * 0.7, ey - eh * 0.55), (cx + ew, ey + eh * 0.5),
                   (cx + ew * 0.2, ey + eh * 0.95)]
            d.polygon(pts, fill=(250, 248, 246), outline=OUT, width=max(3, int(5 * s)))
        return
    if mode == "metal":                     # ধাতব মুখোশ: ফসফর-সবুজ চোখ
        d.polygon([(hx - hr * 1.0, hy - hr * 0.25), (hx - hr * 0.86, hy + hr * 0.55),
                   (hx - hr * 0.42, hy + hr * 1.02), (hx, hy + hr * 1.12),
                   (hx + hr * 0.42, hy + hr * 1.02), (hx + hr * 0.86, hy + hr * 0.55),
                   (hx + hr * 1.0, hy - hr * 0.25), (hx + hr * 0.6, hy + hr * 0.1),
                   (hx - hr * 0.6, hy + hr * 0.1)],
                  fill=(146, 152, 158), outline=OUT, width=max(4, int(7 * s)))
        d.line([(hx, hy - hr * 0.1), (hx, hy + hr * 1.05)], fill=(96, 102, 108),
               width=max(3, int(5 * s)))
        eo = max(0.25, min(1.25, p["eyes"]))
        for sgn in (-1, 1):                 # চোখের ফাটল (eyes-এর সাথে বদলায়)
            ex0 = hx + sgn * hr * 0.18
            ex1 = hx + sgn * hr * 0.72
            th = hr * 0.12 * eo
            d.polygon([(ex0, hy - th * 0.2), (ex1, hy - th * 1.7),
                       (ex1, hy + th), (ex0, hy + th * 1.8)],
                      fill=(18, 16, 20), outline=OUT, width=max(2, int(4 * s)))
            gl = (140, 255, 170)
            d.line([(ex0 + sgn * 6 * s, hy + hr * 0.10), (ex1 - sgn * 10 * s, hy - hr * 0.06)],
                   fill=gl, width=max(3, int(6 * s)))
        for i in range(4):                  # গ্রিল
            yy = hy + hr * (0.62 + i * 0.11)
            d.line([(hx - hr * 0.34, yy), (hx + hr * 0.34, yy)], fill=(96, 102, 108),
                   width=max(3, int(4 * s)))
        return
    ey = hy + hr * 0.10
    ex = hr * 0.36
    eyes = max(0.08, min(1.25, p["eyes"]))
    for sgn in (-1, 1):
        cx = hx + sgn * ex + p["turn"] * 10 * s
        ew, eh = 32 * s, 26 * s * eyes
        # সাদা চোখ
        d.ellipse([cx - ew, ey - eh, cx + ew, ey + eh], fill=(252, 250, 248),
                  outline=OUT, width=max(3, int(5 * s)))
        if eyes > 0.2:
            pr = 11 * s * min(1.0, 0.5 + eyes * 0.5)
            px = cx + p["turn"] * 12 * s
            d.ellipse([px - pr, ey - pr, px + pr, ey + pr], fill=(32, 28, 40))
        # উপরের পাপড়ি (ব্লিংকে নেমে আসে)
        lid = eh * (1.0 - min(1.0, eyes))
        if lid > 1:
            d.rectangle([cx - ew - 2, ey - eh - 2, cx + ew + 2, ey - eh + lid],
                        fill=ch["skin"])
        # ভুরু
        b = max(-1.0, min(1.0, p["brow"]))
        by = ey - eh - 24 * s - b * 8 * s
        d.line([(cx - 30 * s, by + 6 * s * b * sgn), (cx + 30 * s, by - 6 * s * b * sgn)],
               fill=ch["hair"], width=max(5, int(9 * s)))

    # মুখ
    my = hy + hr * 0.58
    m = p["mouth"]                      # ০..১
    shape = p["mshape"]
    mw = 30 * s
    if m < 0.06 and shape == "closed":
        d.line([(hx - mw, my - 4 * s), (hx + mw, my - 4 * s)], fill=OUT,
               width=max(4, int(7 * s)))
    else:
        w = mw * (1.35 if shape == "EE" else (0.8 if shape == "OO" else 1.0))
        h = (14 + 34 * m) * s
        if shape == "OO":
            w *= 0.75
            h *= 1.15
        d.ellipse([hx - w, my - h * 0.45, hx + w, my + h], fill=(58, 26, 34),
                  outline=OUT, width=max(3, int(6 * s)))
        if m > 0.35:                     # জিভ
            d.ellipse([hx - w * 0.45, my + h * 0.30, hx + w * 0.45, my + h * 0.95],
                      fill=(206, 96, 104))
