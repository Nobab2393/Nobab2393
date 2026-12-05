"""ফ্ল্যাট ভেক্টর চরিত্রের স্টাইল-কিট — কার্ড, মুখ, চুল, পোশাক।

রেফারেন্স বোর্ড (৫ জন: দাদু, রহিম, মীনা, তুহিন, মিঠু) থেকে মাপা:
না গ্রেডিয়েন্ট, না শেড, না টেক্সচার — শুধু সমান মোটা কালো রেখা আর ফ্ল্যাট ভর।
প্রতিটা আকৃতি আগে কালিতে একটু বড় করে আঁকা হয়, তারপর রঙে ভরাট — তাই রেখাটা সমান
মোটা থাকে, কোণাও গোল। এটাই এই স্টাইলের পুরো রহস্য।

    python3 style.py            # build/style-sheet.png — ৮টা ভঙ্গি/অবস্থা
"""

import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")

INK = (54, 41, 33)
CARD = (25, 25, 25)
LW = 0.0062                      # রেখার মোটা, কার্ডের প্রস্থের অনুপাতে (নতুন স্টাইল: সরু)
AR = 488 / 248.0                 # কার্ডের উচ্চতা = প্রস্থ × এইটা

PAL = dict(
    dadu=dict(bg=(243, 227, 195), skin=(206, 154, 110), hair=(238, 236, 232)),
    rahim=dict(bg=(215, 235, 208), skin=(165, 106, 68), hair=(28, 24, 22)),
    meena=dict(bg=(246, 217, 227), skin=(198, 138, 94), hair=(28, 24, 22)),
    tuhin=dict(bg=(242, 229, 218), skin=(208, 154, 110), hair=(28, 24, 22)),
    mithu=dict(bg=(243, 235, 226), skin=(198, 138, 94), hair=(28, 24, 22)),
    green=(35, 122, 84), red=(200, 44, 42), gold=(226, 160, 36),
    cream=(247, 245, 240), blue=(148, 97, 47), yellow=(239, 191, 44),
    blush=(238, 148, 156), grey=(120, 120, 124), lilac=(200, 165, 126),
)


# ---------------------------------------------------------------- geometry
def se(cx, cy, rx, ry, n=2.7, pts=180):
    """সুপার-এলিপ্স — মাথার আকৃতি: গোল কোণা, চ্যাপ্টা পাশ।"""
    out = []
    for i in range(pts):
        t = 2 * math.pi * i / pts
        c, s = math.cos(t), math.sin(t)
        out.append((cx + rx * math.copysign(abs(c) ** (2.0 / n), c),
                    cy + ry * math.copysign(abs(s) ** (2.0 / n), s)))
    return out


def bez(p0, p1, p2, t):
    u = 1 - t
    return (u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
            u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1])


class Pen:
    """এক স্কেলে সব মাপ — কার্ডের প্রস্থকে ১ ধরে।"""

    def __init__(self, d, W, S, off=(0, 0)):
        self.d, self.W, self.S = d, W, S
        self.off = off
        self.lw = LW * W * S

    def s(self, v):
        return v * self.W * self.S

    def p(self, xy):
        return (self.s(xy[0]) + self.off[0], self.s(xy[1]) + self.off[1])

    def line(self, pts, fill, w=None, cap="round"):
        d = self.d
        d.line([self.p(q) for q in pts], fill=fill, width=int(w or self.lw),
               joint="curve")
        if cap == "round" and len(pts) >= 2:
            r = (w or self.lw) / 2.0
            for q in (pts[0], pts[-1]):
                x, y = self.p(q)
                d.ellipse([x - r, y - r, x + r, y + r], fill=fill)

    def poly(self, pts, fill, lw=True):
        d = self.d
        P = [self.p(q) for q in pts]
        if lw:
            d.line(P + [P[0]], fill=INK, width=int(self.lw * 2), joint="curve")
        d.polygon(P, fill=fill)

    def ell(self, cx, cy, rx, ry, fill, lw=True):
        d = self.d
        x0, y0 = self.p((cx - rx, cy - ry))
        x1, y1 = self.p((cx + rx, cy + ry))
        if lw:
            e = self.lw
            d.ellipse([x0 - e, y0 - e, x1 + e, y1 + e], fill=INK)
        d.ellipse([x0, y0, x1, y1], fill=fill)

    def rrect(self, x0, y0, x1, y1, r, fill, lw=True):
        d = self.d
        a = self.p((x0, y0))
        b = self.p((x1, y1))
        rr = self.s(r)
        if lw:
            e = self.lw
            d.rounded_rectangle([a[0] - e, a[1] - e, b[0] + e, b[1] + e],
                                radius=rr + e, fill=INK)
        d.rounded_rectangle([a[0], a[1], b[0], b[1]], radius=rr, fill=fill)


# ---------------------------------------------------------------- character
def qbez(a, c, b, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
                    u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]))
    return out


HEAD_CY, HEAD_RX, HEAD_RY = 0.867, 0.320, 0.343
EYE_Y = HEAD_CY - 0.121
BROW_Y = HEAD_CY - 0.255
MOUTH_Y = HEAD_CY + 0.100
NECK_TOP = HEAD_CY + HEAD_RY - 0.06
BODY_TOP = 1.395


def head_pts(cx=0.5, cy=HEAD_CY, rx=HEAD_RX, ry=HEAD_RY, n=2.35, taper=0.10, pts=180):
    """মাথা — উপরে গোল, নিচে একটু সরু।"""
    out = []
    for i in range(pts):
        t = 2 * math.pi * i / pts
        c, sn = math.cos(t), math.sin(t)
        x = math.copysign(abs(c) ** (2.0 / n), c) * rx
        y = math.copysign(abs(sn) ** (2.0 / n), sn) * ry
        if y > 0:
            x *= (1.0 - taper * (y / ry))
        out.append((cx + x, cy + y))
    return out


def cap_pts(cx, cy, rx, ry, hairline, n=2.55, steps=64):
    """চুলের টুপি — মাথার উপরের অংশ, নিচে ঢেউখেলানো হেয়ারলাইন।"""
    top, bot = [], []
    for i in range(steps + 1):
        x = cx - rx + 2 * rx * i / steps
        dx = min(0.999, abs((x - cx) / rx))
        y = cy - ry * (1 - dx ** n) ** (1.0 / n)
        hl = hairline(x)
        top.append((x, y))
        bot.append((x, min(max(y, hl), hl)))
    return top + bot[::-1]


def body_pts(cx=0.5, grow=0.0):
    """শরীরের সিলুয়েট: পাশ সোজা, কাঁধ গোল, গলার কাছে উঁচু।"""
    ht, hb = 0.205 + grow, 0.335 + grow
    top, bot, sh = BODY_TOP - grow, AR + 0.03, 1.62
    left = [(cx - hb, bot), (cx - hb, sh)]
    left += qbez((cx - hb, sh), (cx - hb, top + 0.02), (cx - ht, top), 22)
    left += qbez((cx - ht, top), (cx, top - 0.045), (cx + ht, top), 26)
    right = qbez((cx + ht, top), (cx + hb, top + 0.02), (cx + hb, sh), 22)
    right += [(cx + hb, sh), (cx + hb, bot)]
    return left + right


def draw_char(pen, sp, t=0.0, blink=0.0, smile=0.0, look=(0.0, 0.0),
              nod=0.0, mouth=0.0):
    cx = 0.5
    cy = HEAD_CY + 0.006 * math.sin(t * 1.7) + nod * 0.010
    ink = INK
    skin = sp["skin"]
    hair = sp["hair"]
    hs = sp.get("hair_style", "cap")

    if hs == "bun":
        pen.ell(cx, cy - HEAD_RY - 0.075, 0.108, 0.108, hair)
    if hs == "side_buns":
        for sx in (-1, 1):
            pen.ell(cx + sx * (HEAD_RX - 0.030), cy - 0.175, 0.112, 0.112, hair)
            pen.ell(cx + sx * (HEAD_RX - 0.030), cy - 0.175, 0.032, 0.032,
                    sp.get("bauble", PAL["red"]))

    for sx in (-1, 1):                                   # কান
        pen.ell(cx + sx * (HEAD_RX - 0.020), cy + 0.048, 0.050, 0.066, skin)

    pen.rrect(cx - 0.062, NECK_TOP - 0.06, cx + 0.062, 1.56, 0.020, skin)   # গলা
    pen.poly(head_pts(cx, cy), skin)                     # মাথা
    draw_hair(pen, sp, cx, cy, HEAD_RX, HEAD_RY)
    draw_face(pen, sp, cx, cy, blink=blink, smile=smile, look=look, mouth=mouth)
    draw_body(pen, sp, cx, t)


def draw_hair(pen, sp, cx, cy, rx, ry):
    hair = sp["hair"]
    hs = sp.get("hair_style", "cap")
    bot = cy - (0.205 if hs in ("bun", "side_buns") else 0.262)   # চুলের নিচের কিনারা

    if hs == "bald":
        return

    def line_at(x):
        return bot - 0.034 * math.cos(math.pi * (x - cx) / (rx * 1.7))

    # মাথার রূপরেখা ধরে টুপি — নিচের কিনারায় মাথার বাইরে বেরোয় না
    sil = head_pts(cx, cy - 0.006, rx + 0.006, ry + 0.006, pts=180)
    arc = [(x, y) for (x, y) in sil if y <= line_at(x)]
    arc.sort(key=lambda q: q[0])
    if len(arc) > 4:
        cap = arc + [(x, line_at(x)) for (x, _y) in reversed(arc)]
        pen.poly(cap, hair)

    if hs == "cap_and_band":
        y0, y1 = bot - 0.060, bot + 0.004
        dy = abs((cy - (y0 + y1) / 2.0) / ry)
        dx = rx * (1 - min(0.999, dy) ** 2.35) ** (1 / 2.35) * 0.99
        pen.poly([(cx - dx, y0), (cx + dx, y0), (cx + dx, y1), (cx - dx, y1)],
                 PAL["cream"])
        for k in (-1, 0, 1):
            x = cx + k * 0.105
            pen.line([(x, y0 + 0.004), (x, y1 - 0.004)], PAL["red"], w=pen.s(0.019))
        return

    if hs in ("bun", "side_buns"):
        pen.line([(cx - 0.255, bot + 0.020), (cx - 0.090, bot - 0.030),
                  (cx + 0.090, bot - 0.030), (cx + 0.255, bot + 0.020)],
                 hair, w=pen.s(0.040))
        return


    if hs == "cap_spikes":
        for sx in (-1, 1):
            x0 = cx + sx * 0.026
            pen.poly([(x0, cy - ry + 0.065), (x0 + sx * 0.026, cy - ry - 0.058),
                      (x0 + sx * 0.086, cy - ry + 0.030)], hair)


def draw_face(pen, sp, cx, cy, blink=0.0, smile=0.0, look=(0.0, 0.0), mouth=0.0):
    ink = INK
    rx, ry = HEAD_RX, HEAD_RY
    ey, by, my = EYE_Y + (cy - HEAD_CY), BROW_Y + (cy - HEAD_CY), MOUTH_Y + (cy - HEAD_CY)
    ex = 0.147
    r_ring, r_pup = 0.056, 0.030

    for sx in (-1, 1):                                   # ভুরু — হালকা বাঁক
        x = cx + sx * ex
        pen.line([(x - sx * 0.050, by + 0.017), (x + sx * 0.004, by - 0.002),
                  (x + sx * 0.050, by + 0.012)], ink, w=pen.s(0.013))

    open_ = max(0.0, 1.0 - blink)
    for sx in (-1, 1):                                   # চোখ — সাদা তারা, বড় মণি, ছোট হাইলাইট
        x = cx + sx * ex + look[0] * 0.014
        y = ey + look[1] * 0.010
        ery = 0.011 + (0.053 - 0.011) * open_
        pen.ell(x, y, 0.049, ery, (252, 249, 242))
        if open_ > 0.18:
            k = 0.62 + 0.38 * open_
            pen.ell(x + 0.003 + look[0] * 0.005, y + 0.005,
                    0.027, 0.029 * k, ink, lw=False)
            if open_ > 0.5:
                pen.ell(x - 0.012, y - 0.015, 0.0105, 0.0105, (255, 255, 255), lw=False)

    if sp.get("glasses"):
        gl_r = 0.107
        for sx in (-1, 1):
            x = cx + sx * (ex + 0.006)
            d = pen.d
            x0, y0 = pen.p((x - gl_r, ey - gl_r))
            x1, y1 = pen.p((x + gl_r, ey + gl_r))
            d.ellipse([x0, y0, x1, y1], outline=ink, width=max(1, int(pen.s(0.009))))
        pen.line([(cx - ex + gl_r - 0.010, ey - 0.006), (cx + ex - gl_r + 0.010, ey - 0.006)],
                 ink, w=pen.s(0.009))
        pen.line([(cx + 0.010, ey - 0.030), (cx + 0.004, ey + 0.030),
                  (cx + 0.052, ey + 0.052), (cx + 0.060, ey + 0.092)],
                 ink, w=pen.s(0.011))
    else:
        pen.line([(cx + 0.008, ey - 0.010), (cx - 0.010, ey + 0.045),
                  (cx + 0.026, ey + 0.058), (cx + 0.036, ey + 0.030)],
                 ink, w=pen.s(0.011))

    if sp.get("beard"):
        # দাড়ি: চোয়ালের বাঁক ধরে, মাঝখানে মুখের চারপাশে নেমে আসে, থুতনির নিচে একটু ঝোলে
        ytop_c, ytop_s = my - 0.040, cy + 0.212
        bot, top = [], []
        for i in range(41):
            u = -0.90 + 1.80 * i / 40.0
            x = cx + u * rx * 0.99
            y = cy + ry * 0.98 * (1 - min(0.999, abs(u)) ** 2.3) ** (1 / 2.3)
            drop = 0.022 * (1 - u * u)
            bot.append((x, y + drop))
            k = abs(u)
            top.append((x, ytop_c + (ytop_s - ytop_c) * min(1.0, k) ** 0.7))
        pen.poly(bot + top[::-1], sp["beard_colour"])
    if sp.get("moustache"):
        mc = sp.get("moustache_colour", sp["hair"])
        if sp.get("beard"):
            pen.poly([(cx - 0.086, my - 0.030), (cx - 0.038, my - 0.050),
                      (cx, my - 0.040), (cx + 0.038, my - 0.050),
                      (cx + 0.086, my - 0.030), (cx + 0.040, my + 0.012),
                      (cx, my - 0.004), (cx - 0.040, my + 0.012)], mc)
        else:
            pen.line([(cx - 0.100, my - 0.020), (cx - 0.028, my - 0.038),
                      (cx + 0.028, my - 0.038), (cx + 0.100, my - 0.020)],
                     mc, w=pen.s(0.040))

    if mouth > 0.06:
        pen.ell(cx, my + 0.010, 0.046 + 0.010 * mouth, 0.010 + 0.038 * mouth,
                (96, 44, 40), lw=False)
    elif not sp.get("beard"):
        up = 0.026 * smile
        arc = qbez((cx - 0.084, my - up), (cx, my + 0.085 + up * 0.5), (cx + 0.084, my - up), 18)
        pen.line(arc, ink, w=pen.s(0.013))

    if sp.get("bindi"):
        pen.ell(cx, cy - 0.222, 0.019, 0.019, PAL["red"], lw=False)
    if sp.get("blush"):
        for sx in (-1, 1):
            pen.ell(cx + sx * 0.208, ey + 0.098, 0.042, 0.028, PAL["blush"], lw=False)
    if sp.get("earrings"):
        for sx in (-1, 1):
            pen.ell(cx + sx * 0.352, cy + 0.148, 0.026, 0.032, PAL["gold"], lw=False)


def draw_body(pen, sp, cx, t):
    g = sp["garment"]
    pts = body_pts(cx)
    pen.poly(pts, g["base"])

    if g.get("pattern") not in (None, "plain"):
        tmp = Image.new("RGBA", pen.d._image.size, (0, 0, 0, 0))
        td = ImageDraw.Draw(tmp)
        p2 = Pen(td, pen.W, pen.S)
        pat, acc = g["pattern"], g.get("accent", PAL["cream"])
        top, bot = BODY_TOP, AR + 0.05
        if pat == "grid":
            for k in range(-7, 8):
                p2.line([(cx + k * 0.070, top), (cx + k * 0.070, bot)], acc, w=p2.s(0.009))
            for k in range(14):
                y = top + 0.02 + k * 0.070
                p2.line([(0.0, y), (1.0, y)], acc, w=p2.s(0.009))
        elif pat == "dots":
            for j, yy in enumerate((0.26, 0.42, 0.58, 0.74)):
                for xx in (0.32, 0.50, 0.68):
                    p2.ell(xx + (0.05 if j % 2 else -0.02), top + yy, 0.028, 0.028,
                           acc, lw=False)
        elif pat == "straps":
            for xx in (0.305, 0.695):
                p2.rrect(xx - 0.030, top - 0.02, xx + 0.030, bot, 0.0, acc, lw=False)
        elif pat == "sash":
            p2.line([(0.20, top - 0.02), (0.50, bot)], PAL["cream"], w=p2.s(0.130))
            p2.line([(0.145, top - 0.02), (0.445, bot)], acc, w=p2.s(0.020), cap="flat")
            p2.line([(0.255, top - 0.02), (0.552, bot)], acc, w=p2.s(0.020), cap="flat")
        elif pat == "saree":
            p2.poly([(0.44, top - 0.05), (1.05, top - 0.05), (1.05, bot), (0.16, bot)],
                    acc, lw=False)
            p2.line([(0.415, top - 0.05), (0.135, bot)], PAL["gold"], w=p2.s(0.030), cap="flat")
        mask = Image.new("L", tmp.size, 0)
        md = ImageDraw.Draw(mask)
        md.polygon([(q[0] * pen.W * pen.S, q[1] * pen.W * pen.S) for q in pts], fill=255)
        a = tmp.split()[3]
        pen.d._image.paste(tmp, (0, 0), Image.composite(a, a.point(lambda v: 0), mask))

    if g.get("tie"):
        pen.poly([(cx - 0.052, BODY_TOP + 0.005), (cx + 0.052, BODY_TOP + 0.005),
                  (cx + 0.066, BODY_TOP + 0.285), (cx, BODY_TOP + 0.375),
                  (cx - 0.066, BODY_TOP + 0.285)], g["tie"], lw=False)
        pen.line([(cx - 0.052, BODY_TOP + 0.005), (cx + 0.052, BODY_TOP + 0.005)],
                 INK, w=pen.s(0.012))

    if g.get("collar", True):                            # গলার V
        pen.poly([(cx - 0.066, BODY_TOP - 0.014), (cx, BODY_TOP + 0.140),
                  (cx + 0.066, BODY_TOP - 0.014)], sp["skin"], lw=False)


SPECS = {
    "Dadu": dict(skin=PAL["dadu"]["skin"], hair=PAL["dadu"]["hair"], hair_style="bald",
                 glasses=True, beard=True, beard_colour=PAL["dadu"]["hair"],
                 garment=dict(base=PAL["cream"], pattern="sash", accent=PAL["red"])),
    "Rahim": dict(skin=PAL["rahim"]["skin"], hair=PAL["rahim"]["hair"],
                  hair_style="cap_and_band", moustache=True,
                  garment=dict(base=PAL["green"], pattern="grid",
                               accent=(24, 92, 66))),
    "Meena": dict(skin=PAL["meena"]["skin"], hair=PAL["meena"]["hair"], hair_style="bun",
                  bindi=True, earrings=True,
                  garment=dict(base=PAL["green"], pattern="saree", accent=PAL["red"])),
    "Tuhin": dict(skin=PAL["tuhin"]["skin"], hair=PAL["tuhin"]["hair"],
                  hair_style="cap_spikes", glasses=True,
                  garment=dict(base=PAL["cream"], pattern="straps", accent=PAL["gold"],
                               tie=PAL["blue"])),
    "Mithu": dict(skin=PAL["mithu"]["skin"], hair=PAL["mithu"]["hair"],
                  hair_style="side_buns", blush=True,
                  garment=dict(base=PAL["yellow"], pattern="dots", accent=PAL["red"])),
}


def card(name, w=248, S=3, **act):
    sp = SPECS[name]
    bg = PAL[name.lower()]["bg"]
    im = Image.new("RGBA", (int(w * S), int(w * AR * S)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # কার্ড
    pen = Pen(d, w, S)
    d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=pen.s(0.085),
                        fill=bg + (255,))
    draw_char(pen, sp, **act)
    im = im.resize((int(w), int(w * AR)), Image.LANCZOS)
    # গোল কোণা
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1],
                                        radius=int(w * 0.085), fill=255)
    im.putalpha(m)
    return im


def main():
    os.makedirs(BUILD, exist_ok=True)
    tiles = [card(n) for n in SPECS]
    w, h = tiles[0].size
    sheet = Image.new("RGB", (len(tiles) * (w + 8) + 8, h + 16), CARD)
    x = 8
    for t in tiles:
        sheet.paste(t.convert("RGB"), (x, 8), t)
        x += w + 8
    sheet.save(os.path.join(BUILD, "style-sheet.png"))
    print("style-sheet.png", sheet.size)


if __name__ == "__main__":
    main()
