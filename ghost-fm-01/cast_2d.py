"""A character sheet in the film's own style: three people, one radio, one page.

    python3 cast_2d.py            -> raat-dutar-ghoshona-p1-cast-2d.png
"""

import os

import numpy as np
from PIL import Image, ImageDraw

import deva
import film
import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
W = 1240
PAD = 56
BG = (11, 15, 18)


def figure(name, box_w, box_h):
    """Crop the plate down to the drawing, keeping the ink, and die-cut the cream away."""
    im = Image.open(os.path.join(RAW, name)).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    bg = np.array([250, 243, 226])
    mask = (np.abs(a - bg).sum(axis=2) > 46)
    ys, xs = np.nonzero(mask)
    y0, y1 = max(0, ys.min() - 14), min(im.height, ys.max() + 14)
    x0, x1 = max(0, xs.min() - 14), min(im.width, xs.max() + 14)
    im = im.crop((x0, y0, x1, y1))

    pad = Image.new("RGB", (im.width + 8, im.height + 8), tuple(int(v) for v in bg))
    pad.paste(im, (4, 4))
    im = pad
    a = np.asarray(im).astype(np.int16)
    m = (np.abs(a - bg).sum(axis=2) > 46).astype(np.uint8) * 255
    mask_im = Image.fromarray(m, "L").filter(ImageFilter_soft())

    k = min(box_w / im.width, box_h / im.height)
    size = (max(1, int(im.width * k)), max(1, int(im.height * k)))
    out = im.resize(size, Image.LANCZOS).convert("RGBA")
    out.putalpha(mask_im.resize(size, Image.LANCZOS))
    return out


def ImageFilter_soft():
    from PIL import ImageFilter
    return ImageFilter.GaussianBlur(0.9)


def main():
    rj = figure("char-rj.png", 300, 700)
    mitu = figure("char-mitu.png", 300, 700)
    nana = figure("char-nana.png", 300, 700)
    radio = figure("char-radio.png", 360, 250)

    H = 1700
    sheet = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(sheet)

    # ---- head
    d.ellipse([PAD, 46, PAD + 26, 72], fill=(228, 46, 42))
    d.text((PAD + 38, 40), "ON AIR", font=film.mono(30), fill=(232, 78, 68))
    d.text((W - PAD - 210, 44), "01:58 AM", font=film.mono(26), fill=(150, 80, 72))
    deva.draw_text(sheet, (W // 2, 138), L.TITLE, 76, 700, (236, 242, 240))
    deva.draw_text(sheet, (W // 2, 226), "চরিত্র · ২ডি সেল-শেড", 32, 500, (170, 102, 94))
    d.line([(PAD, 292), (W - PAD, 292)], fill=(150, 52, 46), width=2)

    # ---- three figures
    slot = (W - 2 * PAD) // 3
    top = 340
    for i, (art, cid) in enumerate(((rj, "rj"), (mitu, "mitu"), (nana, "nana"))):
        cx = PAD + i * slot + slot // 2
        x = cx - art.width // 2
        y = top + (700 - art.height) // 2
        d.rectangle([PAD + i * slot + 10, top - 10, PAD + (i + 1) * slot - 10, top + 710],
                    outline=(46, 58, 64), width=2)
        sheet.paste(art, (x, y), art)
        c = L.CAST[cid]
        deva.draw_text(sheet, (cx, top + 764), c["name"], 42, 700, (238, 244, 242))
        deva.draw_text(sheet, (cx, top + 812), c["role"], 22, 400, (150, 172, 170))

    # ---- the radio, and the rules
    ry = 1214
    d.line([(PAD, ry - 34), (W - PAD, ry - 34)], fill=(46, 58, 64), width=2)
    sheet.paste(radio, (PAD + 30, ry + 18), radio)
    deva.draw_text(sheet, (PAD + 30, ry + 268), "রেডিও", 36, 700, (238, 244, 242),
                   anchor="lm")
    deva.draw_text(sheet, (PAD + 30, ry + 316), "ফিলিপস · ১৯৭৮ · ব্যাটারি নেই", 21, 400,
                   (150, 172, 170), anchor="lm")

    x = PAD + 452
    deva.draw_text(sheet, (x, ry + 14), "স্টাইল লক", 32, 700, (232, 78, 68), anchor="lm")
    for i, line in enumerate((
            "ফ্ল্যাট বেস কালার · প্রতি মেটেরিয়ালে ঠিক দুটো টোন।",
            "সমান ওজনের কালো ইঙ্ক কনট্যুর · কোনো গ্রেডিয়েন্ট নেই।",
            "টিল ছায়া, একটাই লাল ON AIR · ফিল্ম গ্রেইন।",
            "শরীর স্থির — শুধু পলক, ভুরু আর ঠোঁট।",
            "চলাফেরা কাটে, নাটকীয়তায় নয়।")):
        deva.draw_text(sheet, (x, ry + 78 + i * 50), line, 22, 400, (176, 194, 192),
                       anchor="lm")

    # ---- feet
    d.line([(PAD, H - 168), (W - PAD, H - 168)], fill=(46, 58, 64), width=2)
    deva.draw_text(sheet, (W // 2, H - 112),
                   "তিন কণ্ঠ · এক শো · রেডিওর ঘোষক আরজেরই কণ্ঠ, ফিল্টার করা", 26, 500,
                   (196, 96, 86))
    deva.draw_text(sheet, (W // 2, H - 62), "রাতের আড্ডা এফএম ১০৩.৩ · পার্ট ১", 22, 400,
                   (120, 142, 140))

    out = os.path.join(HERE, "raat-dutar-ghoshona-p1-cast-2d.png")
    sheet.convert("RGB").save(out)
    print("wrote", out, sheet.size)


if __name__ == "__main__":
    main()
