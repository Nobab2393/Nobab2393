"""sheet — চরিত্র-শিট (রঙ, মুখের স্টেট, হাঁটার পোজ)।"""

import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sk  # noqa: E402

SW, SH = 1440, 2380
BG = (8, 10, 15)
INK = (236, 240, 248)
DIM = (150, 162, 180)

ROLES = {
    "arif": "আরিফ / ‘কবির’ — নায়ক",
    "sikdar": "মাহবুব সিকদার — বিল্ডার",
    "baba": "রহিম উদ্দিন — বাবা",
    "mama": "মামা — ছায়ার মানুষ",
}


def txt(base, text, size, xy, col=INK, anchor="la"):
    im = sk.B().image(text, size, tuple(col) + (255,))
    base.alpha_composite(im, (int(xy[0]), int(xy[1])))
    return im


def fig_img(ch, scale=1.0, **kw):
    p = sk.add(sk.STAND, dict(x=540, **kw))
    lay, mask, feet = sk.figure(p, ch, ground=1500, scale=scale)
    bb = lay.getbbox()
    return lay.crop((max(0, bb[0] - 8), max(0, bb[1] - 8),
                     min(sk.W, bb[2] + 8), min(sk.H, bb[3] + 8)))


def backdrop():
    im = Image.new("RGBA", (SW, SH), BG + (255,))
    d = ImageDraw.Draw(im)
    for i in range(SH):                          # নরম গ্রেডিয়েন্ট
        u = i / SH
        d.line([(0, i), (SW, i)], fill=(int(9 + 7 * (1 - u)), int(11 + 9 * (1 - u)),
                                        int(17 + 13 * (1 - u)), 255))
    # সূক্ষ্ম গ্রিড
    for x in range(0, SW, 60):
        d.line([(x, 0), (x, SH)], fill=(255, 255, 255, 5))
    for y in range(0, SH, 60):
        d.line([(0, y), (SW, y)], fill=(255, 255, 255, 5))
    # আলোর পোঁদ
    gl = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([-260, -520, 900, 620], fill=(120, 170, 235, 40))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(150)))
    return im


def main():
    im = backdrop()
    d = ImageDraw.Draw(im)

    txt(im, "সালাম, স্যার", 74, (78, 58))
    txt(im, "চরিত্র-শিট · সিনেমাটিক স্টিকম্যান · পার্ট ১", 34, (82, 148), DIM)
    d.line([(78, 208), (SW - 78, 208)], fill=(60, 74, 96, 255), width=2)

    faces = [("স্বাভাবিক", dict()), ("পলক", dict(eyes=0.0)),
             ("কথা", dict(mouth=0.62)), ("রাগ", dict(brow=-0.9, mood=-0.7, mouth=0.15)),
             ("আঁতকে", dict(brow=1.0, mood=0.0, mouth=0.95, eyes=1.0))]

    y0 = 250
    for i, (key, ch) in enumerate(sk.CAST.items()):
        col = tuple(ch["col"])
        top = y0 + i * 402
        # কার্ড
        d.rounded_rectangle([78, top, SW - 78, top + 372], 18,
                            fill=(14, 17, 23, 255), outline=(34, 42, 56, 255), width=2)
        # রঙের বার
        d.rounded_rectangle([78, top, 90, top + 372], 6, fill=col + (255,))
        # ফিগার
        fig = fig_img(ch, 0.98, turn=0.08, la_u=12, la_f=30, ra_u=-8, ra_f=18)
        fh = min(fig.height, 330)
        fk = fh / fig.height
        fig = fig.resize((int(fig.width * fk), fh), Image.LANCZOS)
        im.alpha_composite(fig, (150, top + 26))
        # নাম + ভূমিকা
        txt(im, ch["name"], 46, (150 + fig.width + 40, top + 30), col)
        txt(im, ROLES[key], 26, (150 + fig.width + 42, top + 92), DIM)
        txt(im, "#%02X%02X%02X" % col, 24, (150 + fig.width + 42, top + 132), DIM)
        # ফেস-টাইল
        fx = 150 + fig.width + 360
        for j, (label, kw) in enumerate(faces):
            tile = sk.face_tile(104, ch, **kw)
            im.alpha_composite(tile, (fx + j * 118, top + 176))
            lab = sk.B().image(label, 20, tuple(DIM) + (255,))
            im.alpha_composite(lab, (fx + j * 118 + (104 - lab.width) // 2, top + 288))

    # --- হাঁটার সাইকেল
    top = y0 + 4 * 402 + 14
    d.line([(78, top), (SW - 78, top)], fill=(60, 74, 96, 255), width=2)
    txt(im, "হাঁটার সাইকেল — আরিফ", 38, (78, top + 26))
    txt(im, "CONTACT · DOWN · PASSING · UP", 24, (78, top + 78), DIM)
    for j, (ph, name) in enumerate([(0.0, "CONTACT"), (0.13, "DOWN"),
                                    (0.30, "PASSING"), (0.42, "UP")]):
        p = sk.walk(ph, stride=27)
        p.update(x=520, turn=0.35)
        lay, mask, feet = sk.figure(p, sk.CAST["arif"], ground=1500, scale=0.60)
        bb = lay.getbbox()
        crop = lay.crop((bb[0] - 8, bb[1] - 8, bb[2] + 8, bb[3] + 8))
        im.alpha_composite(crop, (96 + j * 330, top + 116))
        lab = sk.B().image(name, 22, tuple(DIM) + (255,))
        im.alpha_composite(lab, (96 + j * 330 + 52, top + 116 + 262))

    im.convert("RGB").save(os.path.join(HERE, "build", "character-sheet.png"))
    print("→ build/character-sheet.png", im.size)


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    main()
