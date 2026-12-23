"""sk — সিনেমাটিক স্টিকম্যান ইঞ্জিন (2.5D রিগ, আলো, আবহ, ক্যামেরা)।

প্রতিটি চরিত্র = জয়েন্ট করা স্টিক ফিগার:
    মাথা · গলা · টরসো · দু'হাত (উপরি+নিম্ন) · দু'পা (উরু+পিন্ডি) · পা
মুখ: চোখ (খোলা/আধা/বন্ধ), ভুরু, ঠোঁট (বন্ধ/ছোট/বড়) — মুডে বদলায়।
সবকিছু পোজ-ভেক্টরে, তাই পোজ ইন্টারপোলেট করা যায় — anticipation,
follow-through, ওজন সবই হাতে লেখা যায়।

    import sk
    f = sk.figure(pose, sk.CAST["arif"], ground=1560)
"""

import math
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
from btext import B  # noqa: E402

W, H = 1080, 1920
FPS = 24
PAD = 140

CAST = {
    "arif":   dict(name="আরিফ", col=(78, 158, 255), cap=True,  skin=(196, 206, 224)),
    "sikdar": dict(name="শিকদার", col=(236, 72, 62),  cap=False, skin=(206, 190, 178)),
    "baba":   dict(name="বাবা", col=(226, 176, 92),  cap=False, skin=(198, 186, 168)),
    "mama":   dict(name="মামা", col=(92, 206, 132),  cap=True,  skin=(198, 192, 176)),
}

DARK = (12, 14, 19)

PROP = dict(head=44, neck=14, torso=170, ua=72, fa=68, th=96, sh=90,
            foot=26, lw=16)


# ---------------------------------------------------------------- অংক
def clamp(v, a, b):
    return a if v < a else (b if v > b else v)


def lerp(a, b, u):
    return a + (b - a) * u


def ease(u):
    u = clamp(u, 0.0, 1.0)
    return u * u * (3 - 2 * u)


def ease_out(u):
    u = clamp(u, 0.0, 1.0)
    return 1 - (1 - u) ** 3


def ease_in(u):
    u = clamp(u, 0.0, 1.0)
    return u ** 3


def dn(a):
    r = math.radians(a)
    return (math.sin(r), math.cos(r))


def upd(a):
    r = math.radians(a)
    return (math.sin(r), -math.cos(r))


def blink_at(t, seed=0.0, lo=2.2, hi=3.9):
    """মধ্যে-মধ্যে পলক — ০..১ (১ = পুরো বন্ধ)।"""
    tt = t + seed
    k = int(tt // lo)
    rnd = (math.sin((k + 1) * 12.9898 + seed * 7.7) * 43758.5453) % 1.0
    period = lo + (hi - lo) * rnd
    ph = tt - k * lo
    if ph > period:
        return 0.0
    d = 0.14
    if ph < d:
        return math.sin(math.pi * ph / d) ** 0.7
    if period - ph < d:
        return math.sin(math.pi * (period - ph) / d) ** 0.7
    return 0.0


# ---------------------------------------------------------------- পোজ
def pose(**kw):
    p = dict(lean=0.0, head=0.0, turn=0.0, nod=0.0,
             la_u=5.0, la_f=9.0, ra_u=-5.0, ra_f=9.0,
             ll_u=3.0, ll_f=-5.0, rl_u=-3.0, rl_f=-4.0,
             bob=0.0, x=0.0, hip=0.0,
             mood=0.12, brow=0.0, mouth=0.0, eyes=1.0)
    p.update(kw)
    return p


def mix(a, b, u):
    out = {}
    for k in a:
        va, vb = a[k], b.get(k, a[k])
        out[k] = lerp(va, vb, u) if isinstance(va, (int, float)) else vb
    return out


def add(a, b, w=1.0):
    out = dict(a)
    for k, v in b.items():
        if isinstance(v, (int, float)) and isinstance(a.get(k), (int, float)):
            out[k] = a[k] + v * w
    return out


STAND = pose(ll_u=3, ll_f=-5, rl_u=-3, rl_f=2)
TALK = pose(la_u=14, la_f=46, ra_u=-10, ra_f=30, mood=0.02)


LEG_TABLE = [(0.00, 19, 3), (0.10, 14, 10), (0.25, 5, 5), (0.40, -6, 4),
             (0.50, -17, 13), (0.60, -14, 46), (0.72, -2, 56), (0.85, 13, 30),
             (0.95, 19, 8), (1.00, 19, 3)]
ARM_TABLE = [(0.00, -16, 20), (0.25, -3, 14), (0.50, 16, 24), (0.75, 3, 30),
             (1.00, -16, 20)]


def _tab(table, u):
    """পর্যায়ক্রমিক টেবিল থেকে মসৃণ ইন্টারপোলেশন।"""
    u = u % 1.0
    for i in range(len(table) - 1):
        a, b = table[i], table[i + 1]
        if a[0] <= u <= b[0]:
            t = (u - a[0]) / max(1e-6, b[0] - a[0])
            t = ease(t)
            return [lerp(a[k], b[k], t) for k in range(1, len(a))]
    return list(table[0][1:])


def walk(phase, stride=1.0, lift=1.0, arm=1.0, lean=6.0):
    """হাঁটার সাইকেল: CONTACT → DOWN → PASSING → UP → উল্টো CONTACT।"""
    p = phase % 1.0
    lh, lk = _tab(LEG_TABLE, p)
    rh, rk = _tab(LEG_TABLE, p + 0.5)
    au_l, af_l = _tab(ARM_TABLE, p + 0.5)
    au_r, af_r = _tab(ARM_TABLE, p)
    bob = -3.4 * (0.5 - 0.5 * math.cos(4 * math.pi * p))
    return pose(lean=lean, head=-2.0, bob=bob,
                ll_u=lh * stride, ll_f=-lk * lift,
                rl_u=rh * stride, rl_f=-rk * lift,
                la_u=au_l * arm, la_f=af_l,
                ra_u=au_r * arm, ra_f=af_r,
                hip=7 * math.sin(2 * math.pi * p), turn=0.22)


# ---------------------------------------------------------------- ফিগার
def _fk(p, s):
    pr = {k: v * s for k, v in PROP.items()}
    chest = (upd(p["lean"])[0] * pr["torso"], upd(p["lean"])[1] * pr["torso"])
    ha = p["lean"] + p["head"]
    head_c = (chest[0] + upd(ha)[0] * (pr["neck"] + pr["head"]),
              chest[1] + upd(ha)[1] * (pr["neck"] + pr["head"]))

    def limb(org, a1, l1, a2, l2):
        d1 = dn(a1)
        j = (org[0] + d1[0] * l1, org[1] + d1[1] * l1)
        d2 = dn(a1 + a2)
        e = (j[0] + d2[0] * l2, j[1] + d2[1] * l2)
        return j, e, d2

    sh = (chest[0] - dn(p["lean"])[0] * 10 - p["hip"] * 0.15, chest[1] + 16)
    el_l, wr_l, _ = limb(sh, p["lean"] + p["la_u"], pr["ua"], p["la_f"], pr["fa"])
    el_r, wr_r, _ = limb(sh, p["lean"] + p["ra_u"], pr["ua"], p["ra_f"], pr["fa"])
    hw = 7 * s
    kn_l, an_l, dl = limb((hw, 0), p["ll_u"], pr["th"], p["ll_f"], pr["sh"])
    kn_r, an_r, dr = limb((-hw, 0), p["rl_u"], pr["th"], p["rl_f"], pr["sh"])
    ft_l = (an_l[0] + dl[0] * pr["foot"], an_l[1] + dl[1] * pr["foot"])
    ft_r = (an_r[0] + dr[0] * pr["foot"], an_r[1] + dr[1] * pr["foot"])
    return dict(chest=chest, head=head_c, sh=sh,
                el_l=el_l, wr_l=wr_l, el_r=el_r, wr_r=wr_r,
                kn_l=kn_l, an_l=an_l, ft_l=ft_l, kn_r=kn_r, an_r=an_r, ft_r=ft_r,
                pr=pr)



def _hair(d, hc, hr, hw, ch, col):
    """চুল: মাথার ওপর নরম ক্রেসেন্ট (সোজা কিনারা নেই) + লম্বা স্ট্র্যান্ড।"""
    kind = ch.get("hair")
    if not kind:
        return
    dark = tuple(int(c * 0.74) for c in col[:3]) + (255,)

    def crescent(drop=0.30, thick=1.05, inner=0.88):
        # বাইরের বৃত্ত রঙিন, ভেতরের বৃত্ত মাথার গাঢ় রঙে → বাঁকা হেয়ারলাইন
        d.ellipse([hc[0] - hw * thick, hc[1] - hr * (thick + 0.04),
                   hc[0] + hw * thick, hc[1] + hr * (thick - 0.02)], fill=dark)
        d.ellipse([hc[0] - hw * inner, hc[1] - hr * inner + hr * drop,
                   hc[0] + hw * inner, hc[1] + hr * inner + hr * drop], fill=DARK + (255,))

    def strand(sgn, length, r0, r1, wob=0.05):
        steps = 26
        inner, outer = [], []
        for i in range(steps):
            u = i / (steps - 1.0)
            x = hc[0] + sgn * hw * (0.86 + wob * math.sin(u * 2.2))
            y = hc[1] - hr * 0.45 + u * hr * length
            r = hw * (r0 + (r1 - r0) * u)
            inner.append((x - sgn * r, y))
            outer.append((x + sgn * r, y))
        d.polygon(inner + outer[::-1], fill=dark)
        tx = (inner[-1][0] + outer[-1][0]) / 2.0
        ty = inner[-1][1]
        r_tip = hw * r1
        d.ellipse([tx - r_tip, ty - r_tip, tx + r_tip, ty + r_tip], fill=dark)

    if kind == "long":
        crescent(drop=0.42, thick=1.06, inner=0.86)
        strand(-1, 2.75, 0.20, 0.075)
        strand(1, 2.75, 0.20, 0.075)
    elif kind == "bun":
        crescent(drop=0.10, thick=1.03, inner=0.93)
        d.ellipse([hc[0] - hw * 0.20, hc[1] - hr * 1.46,
                   hc[0] + hw * 0.20, hc[1] - hr * 1.06], fill=dark)
    elif kind == "pony":
        crescent(drop=0.20, thick=1.04, inner=0.90)
        strand(1, 2.1, 0.22, 0.09, wob=0.22)


def figure(p, ch, ground=None, scale=1.0, alpha=1.0, shade=1.0, face=True):
    """fig → (RGBA লেয়ার, সিলুয়েট, পায়ের y)।"""
    s = scale
    j = _fk(p, s)
    low = max(j["an_l"][1], j["an_r"][1], j["ft_l"][1], j["ft_r"][1])
    oy = (ground - low if ground is not None else 0.0) + p["bob"]
    ox = p["x"]

    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    col = tuple(int(c * shade) for c in ch["col"]) + (255,)
    far = tuple(int(c * shade * 0.72) for c in ch["col"]) + (255,)
    lw = max(2, int(PROP["lw"] * s * 0.70))       # চিকন, স্লিক লাইন

    def P(pt):
        return (ox + pt[0], oy + pt[1] + PAD * 0)

    def lift(c, k=0.5):
        return tuple(int(v + (255 - v) * k) for v in c[:3]) + (c[3] if len(c) > 3 else 255,)

    def chain(pts, c, w, caps=True):
        pp = [P(q) for q in pts]
        ink_w = max(2, int(w + max(3.0, w * 0.30)))
        d.line(pp, fill=DARK + (255,), width=ink_w, joint="curve")
        for e in (pp[0], pp[-1]):
            r = ink_w * 0.5
            d.ellipse([e[0] - r, e[1] - r, e[0] + r, e[1] + r], fill=DARK + (255,))
        d.line(pp, fill=c, width=max(1, int(w)), joint="curve")
        if caps:
            r = w * 0.5
            for e in (pp[0], pp[-1]):
                d.ellipse([e[0] - r, e[1] - r, e[0] + r, e[1] + r], fill=c)
        # চকচকে ভাব — লাইনের কোর-এ হালকা স্ট্রোক (কোনো সিম/সাঁই নেই)
        if w >= 6:
            d.line(pp, fill=lift(c, 0.22), width=max(1, int(w * 0.34)))

    turn = clamp(p["turn"], -1, 1)
    fw = max(2, lw * 0.86)
    # দূরের হাত/পা — একটা টানা রেখা, একটাই বাঁক
    chain([j["sh"], j["el_r"], j["wr_r"]], far, fw)
    chain([(-7 * s, 0), j["kn_r"], j["an_r"], j["ft_r"]], far, fw)
    # কোমরের ছোট রেখা — পা-জোড়া আলাদা করে চেনা যায়
    d.line([P((-7 * s, 0)), P((7 * s, 0))], fill=DARK + (255,), width=int(lw * 1.05) + 6)
    d.line([P((-7 * s, 0)), P((7 * s, 0))], fill=col, width=int(lw * 1.05))
    chain([(0, 0), j["chest"]], col, lw * 1.08)
    chain([(7 * s, 0), j["kn_l"], j["an_l"], j["ft_l"]], col, lw)
    chain([j["sh"], j["el_l"], j["wr_l"]], col, lw)

    # ---------------- পোশাক: শার্ট/কুর্তি, প্যান্ট, জুতা
    dres = ch.get("dress") or {}
    shirt_c = tuple(int(c * shade) for c in dres.get("shirt", (66, 72, 88))) + (255,)
    pant_c = tuple(int(c * shade) for c in dres.get("pant", (38, 44, 60))) + (255,)
    shoe_c = tuple(int(c * shade) for c in dres.get("shoe", (20, 22, 28))) + (255,)
    kurti = float(dres.get("kurti", 0.0))          # ০ = শার্ট, ১ = লম্বা কুর্তি

    hip_c = (0.0, 0.0)
    tx, ty = j["chest"][0] - hip_c[0], j["chest"][1] - hip_c[1]
    tl = math.hypot(tx, ty) or 1.0
    nx, ny = -ty / tl, tx / tl                     # torso-র লম্ব দিক

    def skirt(extra=0.0):
        """শার্ট/কুর্তির আউটলাইন — কাঁধ থেকে কোমর (কুর্তিতে একটু নিচে)।"""
        wtop, wbot = 17.0 * s, 12.0 * s + kurti * 5.5 * s
        top = (j["sh"][0], j["sh"][1] + 2 * s)
        bot = (hip_c[0], hip_c[1] + 6 * s + extra)
        pts = [(top[0] + nx * wtop, top[1] + ny * wtop),
               (top[0] - nx * wtop, top[1] - ny * wtop),
               (bot[0] - nx * wbot, bot[1] - ny * wbot),
               (bot[0] + nx * wbot, bot[1] + ny * wbot)]
        return [P(q) for q in pts]

    # প্যান্ট (কোমর থেকে গোড়ালি)
    for hipx, kn, an, ft in ((7 * s, j["kn_l"], j["an_l"], j["ft_l"]),
                             (-7 * s, j["kn_r"], j["an_r"], j["ft_r"])):
        d.line([P((hipx, 0)), P(kn), P(an), P(ft)], fill=DARK + (255,),
               width=int(lw * 1.55) + 8, joint="curve")
        d.line([P((hipx, 0)), P(kn), P(an), P(ft)], fill=pant_c,
               width=int(lw * 1.55), joint="curve")
        d.line([P((hipx, 0)), P(kn)], fill=lift(pant_c, 0.10),
               width=max(2, int(lw * 0.45)), joint="curve")

    # শার্ট/কুর্তি
    body = skirt(extra=kurti * 26 * s)
    d.polygon(body, fill=shirt_c, outline=DARK + (255,))
    d.line(body + [body[0]], fill=DARK + (255,), width=max(2, int(lw * 0.55)), joint="curve")
    # কলার
    col_top = P((j["sh"][0], j["sh"][1] + 3 * s))
    d.line([(col_top[0] - 5 * s, col_top[1]), (col_top[0], col_top[1] + 8 * s),
            (col_top[0] + 5 * s, col_top[1])], fill=DARK + (255,),
           width=max(2, int(lw * 0.5)), joint="curve")
    # হাতা — কাঁধ থেকে বাহুর অর্ধেক
    for sh_pt, el in ((j["sh"], j["el_l"]), (j["sh"], j["el_r"])):
        ex = sh_pt[0] + (el[0] - sh_pt[0]) * 0.50
        ey = sh_pt[1] + (el[1] - sh_pt[1]) * 0.50
        d.line([P(sh_pt), (ox + ex, oy + ey)], fill=DARK + (255,),
               width=int(lw * 2.6) + 9)
        d.line([P(sh_pt), (ox + ex, oy + ey)], fill=shirt_c, width=int(lw * 2.6))
        r = lw * 1.0
        d.ellipse([ox + ex - r, oy + ey - r, ox + ex + r, oy + ey + r], fill=shirt_c)

    # জুতা
    for ft, dd in ((j["ft_l"], j["an_l"]), (j["ft_r"], j["an_r"])):
        fx, fy = ox + ft[0], oy + ft[1]
        rx, ry = max(8.0, 11 * s), max(5.0, 7 * s)
        d.ellipse([fx - rx - 3, fy - ry - 2, fx + rx + 3, fy + ry + 2], fill=DARK + (255,))
        d.ellipse([fx - rx, fy - ry, fx + rx, fy + ry], fill=shoe_c)

    hc = P(j["head"])
    hr = PROP["head"] * s
    hw = hr * (1.0 - 0.13 * abs(turn))
    d.ellipse([hc[0] - hw, hc[1] - hr, hc[0] + hw, hc[1] + hr],
              fill=DARK + (255,), outline=col, width=max(3, int(lw * 0.8)))
    if ch.get("cap"):
        d.chord([hc[0] - hw * 1.03, hc[1] - hr * 1.05, hc[0] + hw * 1.03, hc[1] + hr * 0.15],
                180, 360, fill=tuple(int(c * shade) for c in ch["col"]) + (255,))
    _hair(d, hc, hr, hw, ch, tuple(int(c * shade) for c in ch["col"]))

    if face:
        rnd_face(d, hc, hr, hw, turn, p, col)

    # আলোর পতন: শরীরের নিচের দিকে হালকা অন্ধকার (ফিল্মের ফিল)
    bb = layer.getbbox()
    if bb:
        crop = layer.crop(bb)
        arr = np.asarray(crop).astype(np.float32)
        yy = np.arange(bb[1], bb[3], dtype=np.float32)[:, None, None]
        top = max(1.0, oy - 300 * s)
        k = np.clip((yy - top) / (low + 900 * s), 0, 1)
        arr[..., :3] *= (1.0 - 0.20 * k ** 1.3)
        layer.paste(Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA"), bb[0:2])

    if alpha < 0.999:
        a = layer.split()[-1].point(lambda v: int(v * alpha))
        layer.putalpha(a)
    return layer, layer.split()[-1], oy + low


def rnd_face(d, hc, hr, hw, turn, p, col):
    ex = hc[0] + turn * hr * 0.28
    spread = hr * 0.33 * (1.0 - 0.16 * abs(turn))
    ey = hc[1] - hr * 0.08 + p["nod"] * hr * 0.14
    eyes = clamp(p["eyes"], 0.0, 1.0)
    br = clamp(p["brow"], -1, 1)
    fc = (240, 242, 248, 255)
    er = max(2.0, hr * 0.115)
    for sx in (-1, 1):
        cx = ex + sx * spread
        if eyes > 0.78:
            d.ellipse([cx - er, ey - er * 1.3, cx + er, ey + er * 1.3], fill=fc)
        elif eyes > 0.32:
            d.rectangle([cx - er, ey - er * 0.15, cx + er, ey + er * 0.65], fill=fc)
        else:
            d.line([(cx - er * 1.15, ey), (cx + er * 1.15, ey)], fill=fc,
                   width=max(2, int(hr * 0.09)))
        by = ey - er * 2.5
        t = br * hr * 0.10 * sx
        d.line([(cx - er * 1.2, by + t), (cx + er * 1.2, by - t)],
               fill=(226, 232, 244, 235), width=max(2, int(hr * 0.085)))

    m = clamp(p["mouth"], 0.0, 1.0)
    my = hc[1] + hr * 0.42 + p["nod"] * hr * 0.10
    mw = hr * 0.34
    mood = clamp(p["mood"], -1, 1)
    if m < 0.10:
        y0 = my + mood * hr * 0.05
        d.line([(ex - mw, y0 - mood * hr * 0.055), (ex, y0 + mood * hr * 0.03),
                (ex + mw, y0 - mood * hr * 0.055)], fill=fc,
               width=max(2, int(hr * 0.08)), joint="curve")
    else:
        hgt = hr * (0.10 + 0.34 * m)
        d.ellipse([ex - mw * (0.70 + 0.45 * m), my - hgt * 0.5,
                   ex + mw * (0.70 + 0.45 * m), my + hgt],
                  fill=(30, 22, 26, 255), outline=fc, width=max(2, int(hr * 0.06)))


def face_tile(size, ch, mouth=0.0, mood=0.1, eyes=1.0, brow=0.0, turn=0.0):
    """চরিত্র-শিটের জন্য আলাদা মাথা (একই ফেস-ইঞ্জিন)।"""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    hr = size * 0.40
    hc = (size / 2.0, size / 2.0)
    hw = hr * (1.0 - 0.13 * abs(turn))
    col = tuple(ch["col"]) + (255,)
    d.ellipse([hc[0] - hw, hc[1] - hr, hc[0] + hw, hc[1] + hr],
              fill=DARK + (255,), outline=col, width=max(4, int(size * 0.035)))
    if ch.get("cap"):
        d.chord([hc[0] - hw * 1.03, hc[1] - hr * 1.05, hc[0] + hw * 1.03, hc[1] + hr * 0.16],
                180, 360, fill=col)
    _hair(d, hc, hr, hw, ch, col)
    rnd_face(d, hc, hr, hw, turn, dict(nod=0.0, eyes=eyes, brow=brow,
                                       mouth=mouth, mood=mood), col)
    return im


def rim_light(im, mask, col=(255, 198, 132), d=(6, -8), blur=2.6, amt=0.8):
    sh = Image.new("L", mask.size, 0)
    sh.paste(mask, (d[0], d[1]))
    edge = np.clip(np.asarray(sh, np.int16) - np.asarray(mask, np.int16), 0, 255).astype(np.uint8)
    e = Image.fromarray(edge, "L").filter(ImageFilter.GaussianBlur(blur)).point(
        lambda v: int(v * amt))
    lay = Image.new("RGBA", mask.size, tuple(col) + (255,))
    lay.putalpha(e)
    im.alpha_composite(lay)


def shadow(im, x, y, w=150, h=30, a=125):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([x - w / 2, y - h / 2, x + w / 2, y + h / 2],
                                fill=(0, 0, 0, a))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(h * 0.42)))


# ---------------------------------------------------------------- আবহ
def room_layers(t, light=(150, 190, 235), ground_y=1500):
    """রাতের অফিস: জানালা+শহর, ব্লাইন্ডের ছায়া, মেঝের আলোর পোঁদ, ডেস্ক।"""
    cw, chh = W + PAD * 2, H + PAD * 2
    far = Image.new("RGB", (cw, chh), (5, 7, 12))
    d = ImageDraw.Draw(far)
    for i in range(chh):
        u = i / chh
        d.line([(0, i), (cw, i)], fill=(int(7 + 9 * (1 - u)), int(10 + 13 * (1 - u)),
                                        int(17 + 20 * (1 - u))))
    # --- জানালা
    wx0, wy0, wx1, wy1 = PAD + 74, PAD + 300, PAD + 660, PAD + 1130
    d.rectangle([wx0, wy0, wx1, wy1], fill=(18, 34, 58))
    rnd = np.random.default_rng(11)
    x = wx0
    while x < wx1:
        bw = int(rnd.integers(40, 88))
        bh = int(rnd.integers(110, 420))
        d.rectangle([x, wy1 - bh, x + bw, wy1], fill=(11, 20, 34))
        for _ in range(int(bw * bh / 4200)):
            lx = x + int(rnd.integers(5, max(6, bw - 9)))
            ly = wy1 - bh + int(rnd.integers(7, max(8, bh - 11)))
            d.rectangle([lx, ly, lx + 6, ly + 8], fill=(132, 138, 96))
        x += bw + int(rnd.integers(3, 14))
    # ব্লাইন্ড — শুধু জানালার উপরের অংশে, ফাঁক-ফাঁক করে
    for i in range(0, 16):
        yy = wy0 + i * 32
        if yy > wy0 + 470:
            break
        dark = 0 if (i % 4 == 3) else 1
        if dark:
            d.rectangle([wx0, yy, wx1, yy + 19], fill=(4, 6, 10))
        else:
            d.rectangle([wx0, yy + 4, wx1, yy + 9], fill=(9, 13, 20))
        d.line([(wx0, yy + 20), (wx1, yy + 20)], fill=(40, 56, 78), width=2)
    d.rectangle([wx0 - 9, wy0 - 9, wx0 + 5, wy1 + 9], fill=(30, 40, 54))
    d.rectangle([wx1 - 5, wy0 - 9, wx1 + 9, wy1 + 9], fill=(24, 33, 46))
    d.rectangle([wx0 - 9, wy1, wx1 + 9, wy1 + 14], fill=(34, 44, 58))

    # --- আলো-রশ্মি (ব্লাইন্ডের ফাঁক দিয়ে)
    rays = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(9):
        off = 34 * i
        rd.polygon([(wx0 + off, wy0), (wx0 + off + 96, wy0),
                    (wx0 + off + 560, chh), (wx0 + off + 350, chh)],
                   fill=tuple(light) + (13,))
    far = Image.alpha_composite(far.convert("RGBA"),
                                rays.filter(ImageFilter.GaussianBlur(18))).convert("RGB")

    # --- বাঁ দিকে দরজার ফ্রেম
    d.rectangle([PAD - 30, PAD + 700, PAD + 40, PAD + ground_y], fill=(3, 5, 9))
    d.rectangle([PAD - 30, PAD + 700, PAD + 40, PAD + 716], fill=(34, 44, 60))

    # --- ডান দিকে মেঝে-ল্যাম্প
    lx = PAD + 900
    d.line([(lx, PAD + 1180), (lx, PAD + ground_y)], fill=(26, 30, 38), width=7)
    d.polygon([(lx - 54, PAD + 1180), (lx + 54, PAD + 1180), (lx + 30, PAD + 1118),
               (lx - 30, PAD + 1118)], fill=(40, 38, 34))
    lamp = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    ImageDraw.Draw(lamp).ellipse([lx - 220, PAD + 960, lx + 220, PAD + 1400],
                                 fill=(255, 186, 110, 40))
    d.rectangle([0, 0, 1, 1], fill=(0, 0, 0))
    far_lamp = lamp.filter(ImageFilter.GaussianBlur(70))

    # --- মেঝে
    fl = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fl)
    fd.rectangle([0, PAD + ground_y, cw, chh], fill=(17, 20, 26, 255))
    for i in range(420):
        yy = PAD + ground_y + i
        u = i / 420
        fd.line([(0, yy), (cw, yy)],
                fill=(int(21 - 12 * u), int(24 - 14 * u), int(31 - 17 * u), 255))
    # বেসবোর্ডের ছায়া
    fd.rectangle([0, PAD + ground_y - 26, cw, PAD + ground_y + 3], fill=(6, 8, 11, 255))
    # মেঝেতে জানালার আলো
    pool = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pool)
    pd.polygon([(PAD + 120, PAD + ground_y - 10), (PAD + 620, PAD + ground_y - 10),
                (PAD + 900, PAD + ground_y + 300), (PAD + 30, PAD + ground_y + 300)],
               fill=tuple(light) + (34,))
    fl = Image.alpha_composite(fl, pool.filter(ImageFilter.GaussianBlur(40)))
    # মেঝেতে হালকা প্রতিফলন
    refl = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    rd2 = ImageDraw.Draw(refl)
    rd2.rectangle([PAD + 90, PAD + ground_y + 4, PAD + 660, PAD + ground_y + 46],
                  fill=(60, 82, 116, 30))
    fl = Image.alpha_composite(fl, refl.filter(ImageFilter.GaussianBlur(26)))
    far = Image.alpha_composite(far.convert("RGBA"), fl)
    far = Image.alpha_composite(far, far_lamp)

    # --- ডেস্ক (কাছের লেয়ার)
    near = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    nd = ImageDraw.Draw(near)
    top = PAD + 1650
    nd.rounded_rectangle([PAD - 90, top, cw - PAD + 90, top + 26], 8, fill=(12, 14, 19, 255))
    nd.rectangle([PAD - 90, top + 26, cw - PAD + 90, chh], fill=(9, 10, 14, 255))
    nd.rounded_rectangle([PAD + 486, top - 6, PAD + 742, top + 4], 4, fill=(56, 54, 46, 255))
    # মনিটরের আভা
    glow = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([PAD + 300, top - 120, PAD + 940, top + 260],
                                 fill=(120, 150, 190, 34))
    near = Image.alpha_composite(near, glow.filter(ImageFilter.GaussianBlur(80)))

    # --- ধুলো
    dust = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dust)
    r2 = np.random.default_rng(3)
    xs, ys, sz = r2.uniform(0, cw, 80), r2.uniform(0, chh, 80), r2.uniform(1.2, 3.2, 80)
    for i in range(80):
        yy = (ys[i] - t * (9 + (i % 5) * 4)) % chh
        xx = xs[i] + math.sin(t * 0.5 + i) * 16
        a = 22 + 26 * (0.5 + 0.5 * math.sin(t * 1.3 + i))
        dd.ellipse([xx - sz[i], yy - sz[i], xx + sz[i], yy + sz[i]],
                   fill=(210, 220, 240, int(a)))
    return [(far, 0.30), (dust, 1.0), (near, 1.34)]


def rain(t, n=120, col=(168, 198, 232), alpha=46, slant=-0.26, speed=1400):
    cw, chh = W + PAD * 2, H + PAD * 2
    lay = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rnd = np.random.default_rng(7)
    for i in range(n):
        x0 = rnd.uniform(-80, cw)
        sp = speed * (0.55 + 0.9 * rnd.random())
        y0 = (rnd.uniform(0, chh) + t * sp) % (chh + 240) - 120
        ln = 40 + 70 * rnd.random()
        a = int(alpha * (0.4 + 0.6 * rnd.random()))
        d.line([(x0, y0), (x0 + slant * ln, y0 + ln)], fill=col + (a,),
               width=1 if ln < 70 else 2)
    return lay


def grade(im, cold=1.0, lift=(3, -3, 8), contrast=1.06, sat=0.92):
    a = np.asarray(im.convert("RGB"), np.float32)
    a = (a - 128) * contrast + 128
    g = a.mean(-1, keepdims=True)
    a = g + (a - g) * sat
    for i in range(3):
        a[..., i] += lift[i] * cold
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def grain(im, seed=1, amount=4.5):
    rnd = np.random.default_rng(seed)
    a = np.asarray(im.convert("RGB"), np.int16)
    n = rnd.normal(0, amount, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))


def vignette(im, strength=0.5):
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    cx, cy = im.width / 2, im.height / 2
    r = np.sqrt(((xx - cx) / cx) ** 2 + ((yy - cy) / cy) ** 2)
    v = np.clip(1 - strength * np.clip(r - 0.42, 0, 2) ** 1.6, 0, 1)[..., None]
    return Image.fromarray((np.asarray(im.convert("RGB"), np.float32) * v).astype(np.uint8))


# ---------------------------------------------------------------- ক্যামেরা
def compose(layers, figs=(), cam=None, rot=None, fore=()):
    """লেয়ার + ফিগার → ফ্রেম। figs = [(fig, feet_y, ground_shadow?)]"""
    cam = cam or {}
    px, py = cam.get("x", 0.0), cam.get("y", 0.0)
    zoom = cam.get("zoom", 1.0)

    canvas = Image.new("RGBA", (W + PAD * 2, H + PAD * 2), (0, 0, 0, 255))
    for lay, par in layers:
        canvas.alpha_composite(lay.convert("RGBA"),
                               (int(PAD - px * par), int(PAD - py * par)))

    for fig in figs:
        flayer, fmask, feet = fig[0], fig[1], fig[2]
        shadow(canvas, fig[3] + PAD, feet + PAD, w=fig[4], h=28, a=120)
        canvas.alpha_composite(flayer, (PAD, PAD))
        m = ImageChops.offset(fmask, PAD, PAD)
        rim_light(canvas, m, (255, 198, 132), (6, -8), 2.4, 0.72)
        rim_light(canvas, m, (108, 168, 226), (-7, -5), 3.0, 0.26)

    for lay, par in fore:
        canvas.alpha_composite(lay.convert("RGBA"),
                               (int(PAD - px * par), int(PAD - py * par)))

    im = canvas.crop((PAD, PAD, PAD + W, PAD + H))
    if abs(zoom - 1.0) > 1e-4:
        cw, chh = W / zoom, H / zoom
        im = im.resize((W, H), Image.LANCZOS,
                       box=(W / 2 - cw / 2, H / 2 - chh / 2, W / 2 + cw / 2, H / 2 + chh / 2))
    if rot:
        im = im.rotate(rot, resample=Image.BICUBIC)
    return im if im.mode == "RGBA" else im.convert("RGBA")


def fig_at(p, ch, ground, scale=1.0, alpha=1.0, shade=1.0):
    """fig + compose-এর জন্য অতিরিক্ত তথ্য (x, shadow width)।"""
    lay, mask, feet = figure(p, ch, ground=ground, scale=scale, alpha=alpha, shade=shade)
    return (lay, mask, feet, p["x"], 150 * scale)


# ---------------------------------------------------------------- ভয়েস খাম
def envelope(path, fps=FPS, sr=16000, smooth=0.55):
    """অডিও → প্রতি ফ্রেমে মুখ খোলার মাত্রা (০..১)।"""
    import subprocess
    try:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        ff = "ffmpeg"
    raw = subprocess.run([ff, "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32)
    hop = int(sr / fps)
    n = len(a) // hop
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    if len(rms) == 0:
        return np.zeros(0, np.float32)
    peak = np.percentile(rms, 92) or 1.0
    e = np.clip(rms / peak, 0, 1)
    e = np.convolve(e, np.ones(3) / 3, mode="same")
    e = np.clip((e - 0.04) / (1 - 0.04), 0, 1) ** 0.85
    return e.astype(np.float32)


def audio_dur(path):
    import subprocess
    try:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        ff = "ffmpeg"
    out = subprocess.run([ff, "-i", path], capture_output=True, text=True).stderr
    for line in out.splitlines():
        if "Duration:" in line:
            h, m, s = line.split("Duration:")[1].split(",")[0].strip().split(":")
            return int(h) * 3600 + int(m) * 60 + float(s)
    return 0.0
