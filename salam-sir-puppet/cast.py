"""ক্যারেক্টার রেফারেন্স — 'সালাম, স্যার' পার্ট ১-এর পুতুল কাস্ট।

    python3 cast.py     →  salam-sir-puppet/build/cast-sheet.png

চার চরিত্র × তিন ভিউ (সামনে / ৩-চতুর্থাংশ / পিঠ) + অভিব্যক্তির সারি।
সব একই রিগে, একই মাপে — তাই শিট থেকেই অনুমান মিলবে।
"""

import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "puppet"))
sys.path.insert(0, os.path.join(HERE, "..", "flat"))

import rig                   # noqa: E402
from btext import B          # noqa: E402

OUT = os.path.join(HERE, "build", "cast-sheet.png")
W, H = 1680, 1820
BG = (250, 245, 234)
INK = (54, 41, 33)
GREY = (146, 130, 112)

CAST = [
    ("arif", "আরিফ", "ছদ্মনাম — কবির হোসেন", "ড্রাইভার"),
    ("sikdar", "মাহবুব সিকদার", "বিল্ডার", "বস"),
    ("baba", "বাবা", "হিসাবরক্ষক", "৮ বছর জেলে"),
    ("young", "কিশোর আরিফ", "ছেলে", "সেই রাতের সাক্ষী"),
]
POSE_STAND = dict(rig.P["stand"])


def label(im, x, y, text, size, col=INK, anchor="mt"):
    B().draw(im, (x, y), text, size, color=tuple(col) + (255,), anchor=anchor)


def main():
    im = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(im)

    label(im, 64, 44, "সালাম, স্যার — পুতুল কাস্ট", 60, anchor="lt")
    label(im, 64, 126, "পার্ট ১ · চার চরিত্র · এক রিগ · কাটআউট, নরম জয়েন্ট", 28, GREY, anchor="lt")
    d.line([(64, 186), (W - 64, 186)], fill=INK + (255,), width=3)

    col_w = (W - 128) // 4
    top, h = 226, 396
    for i, (name, bn, role, note) in enumerate(CAST):
        cx = 64 + i * col_w + col_w // 2
        d.rounded_rectangle([cx - col_w // 2 + 16, top, cx + col_w // 2 - 16, top + h + 156],
                            radius=26, fill=(255, 252, 244, 255),
                            outline=(228, 215, 196, 255), width=2)
        for j, view in enumerate(("front", "34", "back")):
            png = rig.draw(name, 236, POSE_STAND, blink=0.0, smile=0.25, view=view,
                           ground=False, shadow=False)
            im.alpha_composite(png, (int(cx - png.width / 2 + (j - 1) * col_w * 0.30),
                                     top + 88))
        label(im, cx, top + h + 8, bn, 38, anchor="mt")
        label(im, cx, top + h + 62, role, 25, GREY, anchor="mt")
        label(im, cx, top + h + 100, note, 22, GREY, anchor="mt")

    # ---- তিন কোণ (বড়)
    y2 = top + h + 200
    d.line([(64, y2 - 34), (W - 64, y2 - 34)], fill=(228, 215, 196, 255), width=2)
    label(im, 64, y2, "তিন কোণ — সামনে · ৩-চতুর্থাংশ · পিঠ", 32, anchor="lt")
    for i, (name, bn, _r, _n) in enumerate(CAST):
        cx = 64 + i * col_w + col_w // 2
        for j, view in enumerate(("front", "34", "back")):
            png = rig.draw(name, 196, POSE_STAND, blink=0.0, smile=0.25, view=view,
                           ground=False, shadow=False)
            im.alpha_composite(png, (int(cx - png.width / 2 + (j - 1) * col_w * 0.30),
                                     y2 + 50))

    # ---- অভিব্যক্তি
    y3 = y2 + 330
    d.line([(64, y3 - 26), (W - 64, y3 - 26)], fill=(228, 215, 196, 255), width=2)
    label(im, 64, y3, "মুখের ভাব — লিপ-সিঙ্ক এই এনভেলোপেই চলে", 32, anchor="lt")
    EXPR = [("arif", dict(smile=0.15), "সোজা"),
            ("arif", dict(blink=1.0, smile=0.0), "পলক"),
            ("arif", dict(mouth=0.8, smile=0.1), "কথা"),
            ("sikdar", dict(smile=1.0), "হাসি"),
            ("sikdar", dict(mouth=0.7, smile=0.9), "কথা"),
            ("sikdar", dict(smile=0.95), "ঠান্ডা")]
    step = (W - 128) / len(EXPR)
    for i, (name, kw, lab) in enumerate(EXPR):
        png = rig.draw(name, 280, POSE_STAND, ground=False, shadow=False, **kw)
        x = 64 + i * step + (step - png.width) / 2
        im.alpha_composite(png, (int(x), y3 + 60))
        label(im, 64 + i * step + step / 2, y3 + 378, lab, 26, GREY, anchor="mt")

    d.line([(64, H - 86), (W - 64, H - 86)], fill=INK + (255,), width=3)
    label(im, 64, H - 64, "একই উচ্চতা · একই পিন-মাপ · জয়েন্টে ভাঁজ, বোল্ট নয়", 26, GREY,
          anchor="lt")
    im.convert("RGB").save(OUT)
    print(OUT, im.size)


if __name__ == "__main__":
    main()
