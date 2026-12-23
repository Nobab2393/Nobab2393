"""film — «সালাম, স্যার» পার্ট ১ · সিনেমাটিক স্টিকম্যান · ২:১৩ · 1080×1920 · 24 fps।

    python3 film.py --stills 3,6,12      # কয়েকটা ফ্রেম → build/still-*.png
    python3 film.py --all                # সব শট → build/parts/*.mp4
    python3 film.py --build              # concat + অডিও (vo.mix) → মাস্টার

কণ্ঠ ও সময়সূচি: salam-sir-puppet/vo.py (একই ২১টি ক্লিপ, লাইন-ধরে)।
"""

import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "salam-sir-puppet"))

import sets  # noqa: E402
import sk  # noqa: E402
import vo  # noqa: E402

BUILD = os.path.join(HERE, "build")
PARTS = os.path.join(BUILD, "parts")
W, H = sk.W, sk.H
FPS = sk.FPS

# নতুন রঙ-নীতি: আরিফ নীল · সিকদার লাল · বাবা সবুজ · মামা কখনো দেখা যায় না
sk.CAST["baba"]["col"] = (92, 206, 132)
sk.CAST["mama"]["col"] = (92, 206, 132)

SPK = {"arif": ("আরিফ", (78, 158, 255)),
       "sikdar": ("শিকদার", (232, 74, 64)),
       "baba": ("বাবা", (92, 206, 132))}

GROUND_CAR = 1500
GROUND_FLOOR = 1560


def ease(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


def clamp(v, a=0.0, b=1.0):
    return a if v < a else (b if v > b else v)


def env_of(shot, dur):
    return vo.env(shot, dur + 0.4)


def mouth(shot, tl):
    e = ENV.get(shot)
    if e is None:
        return 0.0
    k = int(tl * FPS)
    return float(e[k]) if 0 <= k < len(e) else 0.0


def speak_pose(base, shot, tl, amp=0.35, gesture=True):
    m = mouth(shot, tl)
    p = dict(base)
    p["mouth"] = min(1.0, m * 1.35)
    p["nod"] = amp * m
    p["head"] += 1.2 * m
    if gesture:
        p["ra_u"] -= 12 * m
        p["ra_f"] += 10 * m
    p["brow"] = -0.2 * m
    return p


def idle(p, tl, breath=1.0, blinks=True):
    """শ্বাস + মাইক্রো-মুভ + পলক — কোনো ফ্রেম স্থির নয়।"""
    q = sk.add(p, dict(lean=0.55 * breath * math.sin(2 * math.pi * 0.31 * tl),
                       bob=-1.6 * breath * math.sin(2 * math.pi * 0.31 * tl),
                       head=0.45 * breath * math.sin(2 * math.pi * 0.23 * tl + 0.9),
                       la_u=1.6 * math.sin(2 * math.pi * 0.27 * tl + 1.7)))
    if blinks:
        b = sk.blink_at(tl, seed=hash(("b", id(p))) % 97 * 0.13)
        q["eyes"] = max(0.0, 1.0 - b)
    return q


def fig(p, who, ground, scale=1.5, shade=1.0, alpha=1.0):
    return sk.fig_at(p, sk.CAST[who], ground=ground, scale=scale, shade=shade, alpha=alpha)


# ---------------------------------------------------------------- শটসমূহ
SEATED = dict(lean=7, head=-1, turn=0.2, mood=-0.1,
              ll_u=76, ll_f=-70, rl_u=72, rl_f=-68,
              la_u=40, la_f=-46, ra_u=48, ra_f=-50)


def seated(x=430, **kw):
    p = sk.pose(**SEATED)
    p.update(x=x)
    p.update(kw)
    return p


def shot_wind(tl, dur):
    layers, fore = sets.car_scene(tl, rain=True)
    frame = sk.compose(layers, [], cam=dict(zoom=1.04 + 0.03 * ease(tl / dur), y=40), fore=fore)
    return frame.convert("RGB")


def shot_mirror(tl, dur):
    layers, fore = sets.car_scene(tl, rain=True)
    p = seated(430)
    p = idle(p, tl, 0.7)
    frame = sk.compose(layers, [fig(p, "arif", 1690, 1.52, shade=0.62)],
                       cam=dict(zoom=1.18 + 0.06 * ease(tl / dur), y=-70), fore=fore)
    eyes = clamp(1.0 - sk.blink_at(tl, 2.3, lo=2.6, hi=4.4) * 0.95)
    frame.alpha_composite(sets.mirror_frame(tl, eyes=eyes, turn=0.12 * math.sin(tl * 0.55)))
    return frame.convert("RGB")


def shot_title(tl, dur):
    im = sets.card("সালাম, স্যার", "পার্ট ১ · রিভেঞ্জ থ্রিলার", big=104)
    z = 1.0 + 0.05 * ease(tl / dur)
    cw, ch = W / z, H / z
    im = im.resize((W, H), Image.LANCZOS,
                   box=(W / 2 - cw / 2, H / 2 - ch / 2, W / 2 + cw / 2, H / 2 + ch / 2))
    return im.convert("RGB")


def shot_tv(tl, dur):
    far, mid = sets.tv_layers(tl)
    layers = [(far, 0.3), (mid, 1.0)]
    # ছোট আরিফ টিভির সামনে, পিঠ আমাদের দিকে
    p = sk.pose(x=760, turn=-0.35, lean=3.0, mood=-0.3)
    p = idle(p, tl, 0.7)
    p = speak_pose(p, "tv", tl, amp=0.2, gesture=False)
    frame = sk.compose(layers, [fig(p, "arif", 1620, 1.0, shade=0.42)],
                       cam=dict(zoom=1.03 + 0.05 * ease(tl / dur), y=40))
    return frame.convert("RGB")


def shot_arrest(tl, dur):
    im = Image.new("RGB", (W, H), (5, 6, 9)).convert("RGBA")
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(9 + 8 * (1 - u)), int(11 + 10 * (1 - u)),
                                        int(16 + 13 * (1 - u)), 255))
    # ভিড়ের সিলুয়েট (সামনে-পেছনে দুই স্তর)
    rnd = np.random.default_rng(17)
    for yy, col in [((1240, 1450), (10, 13, 18)), ((1400, 1600), (4, 5, 8))]:
        for i in range(12):
            x = rnd.uniform(-40, W + 40)
            y = rnd.uniform(*yy)
            r = rnd.uniform(30, 48)
            d.ellipse([x - r, y - r * 2.1, x + r, y], fill=col + (255,))
            d.rectangle([x - r * 1.7, y, x + r * 1.7, H], fill=col + (255,))
    # প্রেস ফ্ল্যাশ — উজ্জ্বল বিন্দু, পুরো ফ্রেম সাদা নয়
    fl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fl)
    for k in range(3):
        ph = (tl * 0.9 + k * 0.41) % 1.0
        if ph < 0.22:
            a = int(150 * (1 - ph / 0.22) ** 1.6)
            x = 720 + 180 * math.sin(k * 2.1)
            y = 620 + 120 * math.cos(k * 1.7)
            fd.ellipse([x - 260, y - 260, x + 260, y + 260], fill=(255, 250, 240, a))
    im = Image.alpha_composite(im, fl.filter(ImageFilter.GaussianBlur(70)))
    # বাবা (সবুজ) — হাতকড়া, হাত পেছনে
    pb = sk.pose(x=470, lean=-4.0, head=-6.0, turn=0.15, mood=-0.55,
                 la_u=-24, la_f=-40, ra_u=-28, ra_f=-44, ll_u=8, rl_u=-8)
    pb = idle(pb, tl, 0.5)
    frame = sk.compose([(im, 1.0)], [fig(pb, "baba", 1600, 1.35, shade=0.95)],
                       cam=dict(zoom=1.05 + 0.06 * ease(tl / dur), y=40))
    return frame.convert("RGB")


def shot_jail(tl, dur):
    far, mid = sets.jail_layers(tl)
    layers = [(far, 0.4), (mid, 1.0)]
    p = sk.pose(x=450, lean=1.0, head=3.0, turn=0.05, mood=-0.5,
                la_u=-6, la_f=-24, ra_u=-8, ra_f=-26, ll_u=2, rl_u=-2)
    p = idle(p, tl, 0.6)
    # বাবার সংলাপ (মাঝের লাইন) ঠোঁটে
    if 4.2 < tl < 9.4:
        p["mouth"] = min(1.0, mouth("jail", tl) * 1.3)
        p["nod"] = 0.2 * mouth("jail", tl)
    frame = sk.compose(layers, [fig(p, "baba", 1560, 1.5, shade=0.62)],
                       cam=dict(zoom=1.04 + 0.05 * ease(tl / dur), y=30))
    return frame.convert("RGB")


def shot_jail2(tl, dur):
    far, mid = sets.jail_layers(tl)
    # দরজা বন্ধ হয়ে আসে (শিক বন্ধ)
    lay = far.convert("RGBA")
    close = ease(tl / (dur * 0.55))
    door = Image.new("RGBA", (sets.CW, sets.CH), (0, 0, 0, 0))
    dd = ImageDraw.Draw(door)
    wdoor = int((1 - close) * 0)  # শিক সরু হয় না; বরং অন্ধকার নেমে আসে
    shade = Image.new("RGBA", (sets.CW, sets.CH), (0, 0, 0, int(200 * close)))
    lay = Image.alpha_composite(lay, shade)
    layers = [(lay, 0.4), (mid, 1.0)]
    pb = sk.pose(x=430, lean=-2, turn=0.1, mood=-0.6, la_u=-4, ra_u=-4)
    pb = idle(pb, tl, 0.4)
    frame = sk.compose(layers, [fig(pb, "baba", 1560, 1.42, shade=0.45 * (1 - close) + 0.1)],
                       cam=dict(zoom=1.03 + 0.07 * ease(tl / dur), y=20))
    return frame.convert("RGB")


def shot_shave(tl, dur):
    far, mid = sets.bath_layers(tl)
    frame = sk.compose([(far, 0.5), (mid, 1.0)], [],
                       cam=dict(zoom=1.10 + 0.06 * ease(tl / dur), y=-40))
    # মিররে আরিফের মুখ — দাড়ি কামানো
    mir = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(mir)
    mx0, my0, mx1, my1 = 170, 400, 910, 1180
    d.rounded_rectangle([mx0, my0, mx1, my1], 30, fill=(17, 24, 30, 255),
                        outline=(58, 74, 88, 255), width=6)
    face = sk.face_tile(420, sk.CAST["arif"], mouth=0.0, mood=-0.1,
                        eyes=clamp(1.0 - sk.blink_at(tl, 5.1) * 0.9))
    mir.alpha_composite(face, ((W - face.width) // 2, my0 + 120))
    # ক্ষুর — থুতনির কাছে, কাঁপা হাত
    tr = 1.2 * math.sin(tl * 11.0)
    rx, ry = W / 2 + 190 + tr, my0 + 520
    d.line([(rx, ry), (rx + 90, ry - 60)], fill=(198, 214, 226, 235), width=9)
    d.line([(rx + 90, ry - 60), (rx + 132, ry - 84)], fill=(120, 140, 155, 235), width=14)
    d.line([(rx + 40, ry + 120), (rx + 60, ry - 20)], fill=(78, 158, 255, 220), width=13)
    # কাচে বাষ্প ও গ্লিন্ট
    d.line([(mx0 + 60, my1 - 40), (mx1 - 140, my0 + 40)], fill=(210, 238, 245, 20), width=40)
    mir = mir.filter(ImageFilter.GaussianBlur(0.8))
    frame.alpha_composite(mir)
    return frame.convert("RGB")


def shot_idcard(tl, dur):
    im = Image.new("RGB", (W, H), (6, 8, 11)).convert("RGBA")
    d = ImageDraw.Draw(im)
    im = sets.glow(im, [80, 420, 1020, 1420], (60, 120, 150), 30, 160)
    z = 1.06 - 0.06 * ease(tl / dur)
    cw, chh = int(760 * z), int(470 * z)
    x0, y0 = (W - cw) // 2, 780 - chh // 2 + 120
    d.rounded_rectangle([x0, y0, x0 + cw, y0 + chh], 26, fill=(196, 206, 200, 255))
    d.rounded_rectangle([x0, y0, x0 + cw, y0 + int(96 * z)], 26, fill=(44, 96, 120, 255))
    hdr = sets.sk.B().image("পরিচয়পত্র", int(40 * z), (250, 252, 255, 255))
    im.alpha_composite(hdr, (x0 + 30, y0 + 26))
    px, py, ps = x0 + 40, y0 + 140, int(240 * z)
    d.rectangle([px, py, px + ps * 0.8, py + ps], fill=(30, 40, 48, 255))
    face = sk.face_tile(int(ps * 0.9), sk.CAST["arif"], mouth=0.0, mood=0.05)
    im.alpha_composite(face, (int(px - ps * 0.05), int(py - ps * 0.02)))
    nm = sets.sk.B().image("কবির হোসেন", int(62 * z), (18, 26, 32, 255))
    im.alpha_composite(nm, (px + int(ps * 0.95), py + 20))
    rl = sets.sk.B().image("ড্রাইভার · মাহবুব সিকদার গ্রুপ", int(34 * z), (40, 60, 70, 255))
    im.alpha_composite(rl, (px + int(ps * 0.95), py + int(120 * z)))
    return im.convert("RGB")


def shot_office(tl, dur):
    far, mid = sets.office_layers(tl)
    fore = Image.new("RGBA", (sets.CW, sets.CH), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fore)
    top = sets.PAD + 1500
    fd.rectangle([0, top, sets.CW, sets.CH], fill=(9, 11, 15, 255))
    fd.rounded_rectangle([sets.PAD - 100, top - 40, sets.CW - sets.PAD + 100, top + 30],
                         10, fill=(16, 20, 26, 255))
    fd.line([(sets.PAD - 100, top - 40), (sets.CW - sets.PAD + 100, top - 40)],
            fill=(54, 70, 84, 255), width=4)
    layers = [(far, 0.35), (mid, 1.0)]
    ps = sk.pose(x=430, turn=-0.5, lean=2.0, mood=0.45, la_u=38, la_f=26, ra_u=10, ra_f=18)
    ps = idle(ps, tl, 0.55)
    ps = speak_pose(ps, "office", tl, 0.3)
    ps["mood"] = 0.45
    pa = sk.pose(x=700, turn=0.55, lean=3.0, mood=-0.15, la_u=6, la_f=12)
    pa = idle(pa, tl, 0.8)
    frame = sk.compose(layers, [fig(pa, "arif", 1560, 1.62, shade=0.7),
                                fig(ps, "sikdar", 1560, 1.66, shade=1.0)],
                       cam=dict(zoom=1.06 + 0.05 * ease(tl / dur), y=60), fore=[(fore, 1.5)])
    return frame.convert("RGB")


def shot_dash(tl, dur):
    layers, fore = sets.car_scene(tl, rain=False)
    p = seated(300, la_u=54, la_f=-52, ra_u=60, ra_f=-56)
    frame = sk.compose(layers, [fig(p, "arif", 1700, 1.55, shade=0.55)],
                       cam=dict(zoom=1.22 + 0.05 * ease(tl / dur), y=300), fore=fore)
    sets.recorder(frame, 330, 1290, tl, 1.0)
    return frame.convert("RGB")


def shot_file(tl, dur):
    layers, fore = sets.car_scene(tl, rain=True)
    frame = sk.compose(layers, [], cam=dict(zoom=1.10 + 0.05 * ease(tl / dur), y=200), fore=fore)
    d = ImageDraw.Draw(frame)
    bx, by = 120, 1240
    d.polygon([(bx, by), (bx + 560, by - 40), (bx + 600, by + 300), (bx + 20, by + 340)],
              fill=(18, 20, 25, 255))
    d.polygon([(bx + 40, by + 10), (bx + 520, by - 24), (bx + 548, by + 180),
               (bx + 64, by + 214)], fill=(32, 34, 39, 255))
    open_a = ease(clamp((tl - 1.2) / 2.2))
    if open_a > 0:
        fw, fh = 470, 300
        fy = by + 60 - 40 * open_a
        d.rectangle([bx + 60, fy, bx + 60 + fw, fy + fh], fill=(200, 196, 182, 255))
        for i in range(8):
            d.line([(bx + 84, fy + 34 + i * 32), (bx + 60 + fw - 40, fy + 28 + i * 32)],
                   fill=(126, 124, 112, 150), width=3)
        for i in range(5):
            yy = fy + 62 + i * 44
            pts = [(bx + 110 + k * 5, yy + 10 * math.sin(k * 0.9 + i)) for k in range(38)]
            d.line([(float(a), float(b)) for a, b in pts], fill=(38, 46, 84, 210), width=3)
    # ব্যাগের জিপ ও কিনারা
    d.line([(bx + 30, by + 6), (bx + 545, by - 28)], fill=(70, 78, 88, 255), width=7)
    for i in range(14):
        d.line([(bx + 60 + i * 36, by + 2), (bx + 66 + i * 36, by - 20)],
               fill=(96, 104, 112, 255), width=4)
    # কাঁপা হাত — কাগজের কিনারায়
    tr = 1.4 * math.sin(tl * 13.0) + 0.8 * math.sin(tl * 27.0)
    hx, hy = 640 + tr, 1360 + 0.7 * tr
    d.line([(hx, hy), (hx + 66, hy + 30)], fill=(78, 158, 255, 245), width=22)
    d.line([(hx + 66, hy + 30), (hx + 118, hy + 6)], fill=(78, 158, 255, 245), width=18)
    return frame.convert("RGB")


def shot_note(tl, dur):
    im = sets.note_plate(tl, zoom=1.10 + 0.22 * ease(tl / dur))
    return im.convert("RGB")


def heart(d, x, y, s, col):
    d.ellipse([x - s, y - s * 0.9, x, y + s * 0.1], fill=col)
    d.ellipse([x, y - s * 0.9, x + s, y + s * 0.1], fill=col)
    d.polygon([(x - s, y - s * 0.05), (x + s, y - s * 0.05), (x, y + s * 1.15)], fill=col)


def shot_phone(tl, dur):
    layers, fore = sets.car_scene(tl, rain=True)
    p = seated(360, turn=0.42, head=2.0, mood=-0.3)
    p = idle(p, tl, 0.6)
    frame = sk.compose(layers, [fig(p, "arif", 1700, 1.55, shade=0.95)],
                       cam=dict(zoom=1.16 + 0.05 * ease(tl / dur), y=90), fore=fore)
    # ফোনের স্ক্রিন — উজ্জ্বল একমাত্র জিনিস
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    x, y, w, h = 690, 1080, 260, 500
    d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], 30,
                        fill=(10, 12, 16, 255), outline=(46, 54, 66, 255), width=5)
    d.rounded_rectangle([x - w / 2 + 10, y - h / 2 + 10, x + w / 2 - 10, y + h / 2 - 10], 24,
                        fill=(212, 236, 244, 255))
    d.rectangle([x - w / 2 + 10, y - h / 2 + 10, x + w / 2 - 10, y - h / 2 + 120],
                fill=(178, 214, 226, 255))
    nm = sk.B().image("মামা", 52, (16, 24, 30, 255))
    lay.alpha_composite(nm, (int(x - nm.width / 2) - 26, int(y - h / 2 + 150)))
    heart(d, x + 62, y - h / 2 + 178, 17, (220, 60, 60, 255))
    pulse = 0.62 + 0.38 * math.sin(tl * 6.2)
    d.ellipse([x - 52, y + 30, x + 52, y + 134], fill=(38, 176, 92, int(210 * pulse)))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([x - 330, y - 360, x + 330, y + 360], fill=(150, 210, 230, 60))
    frame.alpha_composite(gl.filter(ImageFilter.GaussianBlur(90)))
    frame.alpha_composite(lay)
    return frame.convert("RGB")


def shot_back(tl, dur):
    layers, fore = sets.car_scene(tl, rain=True)
    o = ease(clamp((tl - 0.3) / 1.1))
    spill = Image.new("RGBA", (sets.CW, sets.CH), (0, 0, 0, 0))
    pd = sets.PAD
    ImageDraw.Draw(spill).polygon([(pd + 120, pd + 1240), (pd + 860, pd + 1160),
                                   (pd + 940, pd + 1900), (pd + 40, pd + 1900)],
                                  fill=(150, 200, 218, int(46 * o)))
    near_lay = spill.filter(ImageFilter.GaussianBlur(60))
    layers = [(lay, par) for lay, par in layers] + [(near_lay, 1.2)]
    ps = sk.pose(x=300, turn=0.4, lean=-1.0, mood=0.3,
                 ll_u=70, ll_f=-62, rl_u=66, rl_f=-60,
                 la_u=18, la_f=56, ra_u=-6, ra_f=22)
    ps = idle(ps, tl, 0.35)
    ps = speak_pose(ps, "back", tl, 0.3)
    frame = sk.compose(layers, [fig(ps, "sikdar", 1700, 1.95, shade=0.62)],
                       cam=dict(zoom=1.06 + 0.08 * ease(tl / dur), y=60), fore=fore)
    if tl > 3.2:
        sets.recorder(frame, 760, 1200, tl, 1.2)
    return frame.convert("RGB")


def shot_silence(tl, dur):
    im = Image.new("RGBA", (W, H), (3, 4, 6, 255))
    d = ImageDraw.Draw(im)
    b = 0.35 + 0.65 * abs(math.sin(tl * 1.4))
    d.ellipse([W / 2 - 7, H / 2 - 7, W / 2 + 7, H / 2 + 7], fill=(255, 40, 32, int(200 * b)))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([W / 2 - 180, H / 2 - 180, W / 2 + 180, H / 2 + 180],
                               fill=(255, 40, 30, int(26 * b)))
    im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(60)))
    return im.convert("RGB")


def shot_reveal(tl, dur):
    layers, fore = sets.car_scene(tl, rain=False)
    ps = sk.pose(x=700, turn=0.02, lean=-2.0, mood=0.4, la_u=16, la_f=44)
    ps = idle(ps, tl, 0.3)
    ps = speak_pose(ps, "reveal", tl, 0.25, gesture=True)
    ps["mood"] = 0.45
    ps["brow"] = 0.4
    frame = sk.compose(layers, [fig(ps, "sikdar", 1600, 2.15, shade=0.9)],
                       cam=dict(zoom=1.16 + 0.05 * ease(tl / dur), y=-40), fore=fore)
    # আরিফের চোখ মিররে
    mf = sets.mirror_frame(tl, eyes=1.0, turn=0.3, brow=0.5, back_seat=False)
    frame.alpha_composite(mf.crop((0, 0, sets.CW, sets.CH)).transform(
        (sets.CW, sets.CH), Image.AFFINE, (1, 0, -330, 0, 1, 210)))
    sets.recorder(frame, 880, 1250, tl, 1.25)
    return frame.convert("RGB")


def shot_black(tl, dur):
    a = int(255 * (1 - ease(tl / (dur * 0.8))))
    im = Image.new("RGBA", (W, H), (2, 2, 3, 255))
    d = ImageDraw.Draw(im)
    d.ellipse([W / 2 - 6, H / 2 - 6, W / 2 + 6, H / 2 + 6], fill=(255, 40, 32, a))
    return im.convert("RGB")


def shot_next(tl, dur):
    im = sets.card("পার্ট ২: মামা কেন?", None, big=88)
    sub = sk.B().image("পরের পার্ট মিস করবেন না · ফলো করুন", 38, (150, 176, 190, 255))
    im.alpha_composite(sub, ((W - sub.width) // 2, int(H * 0.56)))
    z = 1.0 + 0.03 * ease(tl / dur)
    cw, chh = W / z, H / z
    return im.resize((W, H), Image.LANCZOS,
                     box=(W / 2 - cw / 2, H / 2 - chh / 2, W / 2 + cw / 2,
                          H / 2 + chh / 2)).convert("RGB")


def shot_end(tl, dur):
    im = Image.new("RGB", (W, H), (4, 5, 8)).convert("RGBA")
    t1 = sk.B().image("সালাম, স্যার", 74, (226, 232, 240, 255))
    t2 = sk.B().image("পার্ট ১ সম্পূর্ণ", 44, (150, 176, 190, 255))
    im.alpha_composite(t1, ((W - t1.width) // 2, 780))
    im.alpha_composite(t2, ((W - t2.width) // 2, 780 + t1.height + 24))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([W / 2 - 420, 620, W / 2 + 420, 1200],
                               fill=(60, 130, 150, 26))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(120)))
    return im.convert("RGB")


# ---------------------------------------------------------------- টাইমলাইন
SHOTS = [
    ("wind", shot_wind, None, 2.2),
    ("mirror", shot_mirror, None, None),
    ("title", shot_title, None, 2.4),
    ("tv", shot_tv, None, None),
    ("arrest", shot_arrest, None, 6.6),
    ("jail", shot_jail, None, None),
    ("jail2", shot_jail2, None, 5.6),
    ("shave", shot_shave, None, None),
    ("idcard", shot_idcard, None, 4.0),
    ("office", shot_office, None, None),
    ("dash", shot_dash, None, None),
    ("file", shot_file, None, None),
    ("note", shot_note, None, None),
    ("phone", shot_phone, None, 5.4),
    ("back", shot_back, None, None),
    ("silence", shot_silence, None, 3.0),
    ("reveal", shot_reveal, None, None),
    ("black", shot_black, None, 1.6),
    ("next", shot_next, None, 5.0),
    ("end", shot_end, None, 5.0),
]

ENV = {}


def timeline():
    out = []
    for name, fn, _x, fixed in SHOTS:
        if fixed is None:
            need = vo.need(name) + 0.15
            d = max(need, 3.0)
        else:
            d = fixed
        out.append(dict(name=name, dur=round(d, 2), fn=fn))
    return out


# ---------------------------------------------------------------- সাবটাইটেল
def fit(text, size, maxw=950):
    im = sk.B().image(text, size, (255, 255, 255, 255))
    if im.width <= maxw:
        return text, size
    words = text.split(" ")
    best, bi = None, 1
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        w = max(sk.B().image(a, size, (255, 255, 255, 255)).width,
                sk.B().image(b, size, (255, 255, 255, 255)).width)
        if best is None or w < best:
            best, bi = w, i
    a, b = " ".join(words[:bi]), " ".join(words[bi:])
    if best <= maxw:
        return a + "\n" + b, size
    return text, max(34, int(size * maxw / im.width))


def draw_subs(im, text, who, alpha):
    if alpha <= 0.02:
        return
    name, col = SPK.get(who, SPK["arif"])
    text, size = fit(text, 50)
    lines = text.split("\n")
    imgs = [sk.B().image(ln, size, (250, 246, 238, 255)) for ln in lines]
    lh = int(size * 1.34)
    y = 1580 - (len(imgs) - 1) * lh
    d = ImageDraw.Draw(im)
    for i in range(340):
        d.line([(0, H - 340 + i), (W, H - 340 + i)],
               fill=(2, 4, 8, int(150 * alpha * (i / 340) ** 1.5)))
    for k, s in enumerate(imgs):
        x = (W - s.width) // 2
        yy = y + k * lh
        sh = sk.B().image(lines[k], size, (0, 0, 0, int(205 * alpha)))
        for dx, dy in ((2, 3), (-2, 3), (2, -3), (-2, -3)):
            im.alpha_composite(sh, (x + dx, yy + dy))
        if alpha < 1:
            s = s.copy()
            s.putalpha(s.split()[-1].point(lambda v: int(v * alpha)))
        im.alpha_composite(s, (x, yy))
        if k == 0:
            lab = sk.B().image(name, 23, tuple(col) + (int(232 * alpha),))
            im.alpha_composite(lab, (x, yy - 34))
            d.rectangle([x - 29, yy + 8, x - 25, yy + 50],
                        fill=tuple(col) + (int(255 * alpha),))


def subs_for(sc, tl, im):
    for start, d, text, who, key in vo.plan(sc["name"]):
        if start - 0.1 <= tl <= start + d + 0.25:
            a = min(1.0, (tl - (start - 0.1)) / 0.22)
            b = min(1.0, (start + d + 0.25 - tl) / 0.22)
            draw_subs(im, text, who, max(0.0, min(a, b)))


# ---------------------------------------------------------------- রেন্ডার
def render_shot(sc, out_w=1080):
    name, dur, fn = sc["name"], sc["dur"], sc["fn"]
    n = int(round(dur * FPS))
    path = os.path.join(PARTS, name + ".mp4")
    if name in vo.LINES:
        ENV[name] = env_of(name, dur)
    ff = vo.ffmpeg()
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "21",
           "-x264-params", "keyint=48:min-keyint=24", "-pix_fmt", "yuv420p", path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        tl = i / FPS
        im = fn(tl, dur).convert("RGBA")
        subs_for(sc, tl, im)
        im = sk.grade(im.convert("RGB"), cold=0.9, contrast=1.05, sat=0.9)
        im = sk.vignette(im, 0.42)
        im = sk.grain(im, seed=i * 7 + 11, amount=3.4)
        proc.stdin.write(im.tobytes())
    proc.stdin.close()
    proc.wait()
    print("  ✓", name, n, "frames", os.path.getsize(path) // 1024, "KB", flush=True)


def build():
    T = timeline()
    lst = os.path.join(PARTS, "list.txt")
    with open(lst, "w") as f:
        for s in T:
            f.write("file '%s'\n" % os.path.join(PARTS, s["name"] + ".mp4"))
    aud = vo.mix([(s["name"], s["dur"]) for s in T], os.path.join(BUILD, "film-audio.wav"))
    ff = vo.ffmpeg()
    master = os.path.join(HERE, "salam-sir-stickman-1080x1920.mp4")
    subprocess.run([ff, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-i", aud, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", master], check=True)
    small = os.path.join(HERE, "salam-sir-stickman-720x1280.mp4")
    subprocess.run([ff, "-y", "-v", "error", "-i", master, "-vf", "scale=720:1280",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "25",
                    "-maxrate", "2.4M", "-bufsize", "4.8M", "-c:a", "copy",
                    "-movflags", "+faststart", small], check=True)
    print("→", master, os.path.getsize(master) // 1024, "KB")
    print("→", small, os.path.getsize(small) // 1024, "KB")


def main():
    os.makedirs(PARTS, exist_ok=True)
    T = timeline()
    args = sys.argv[1:]
    if "--stills" in args:
        want = args[args.index("--stills") + 1].split(",")
        for sc in T:
            if sc["name"] not in want:
                continue
            if sc["name"] in vo.LINES:
                ENV[sc["name"]] = env_of(sc["name"], sc["dur"])
            for frac in (0.35, 0.8):
                tl = sc["dur"] * frac
                im = sc["fn"](tl, sc["dur"]).convert("RGBA")
                subs_for(sc, tl, im)
                im = sk.grade(im.convert("RGB"), cold=0.9, contrast=1.05, sat=0.9)
                im = sk.vignette(im, 0.42)
                p = os.path.join(BUILD, "still-%s-%d.png" % (sc["name"], int(frac * 100)))
                im.save(p)
                print("→", p)
    elif "--all" in args:
        for sc in T:
            render_shot(sc)
    elif "--build" in args:
        build()


if __name__ == "__main__":
    main()
