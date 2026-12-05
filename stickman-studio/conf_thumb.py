"""কনফেশন পেজের কুত্তা — পার্ট ১: কভার/থাম্বনেইল (1080×1920)।

আলাদা করে রেন্ডার করা একটা ফ্রেমের উপরে টাইটেল + ১৮+ ব্যাজ বসানো হয়,
যাতে ভিডিওর প্রথম ফ্রেমের সাথে মিল থাকে।
"""
import os

import sk
from PIL import Image, ImageDraw

import confession_film as cf

BUILD = cf.BUILD
W, H = cf.W, cf.H


def thumb(t=21.6):
    # সাবটাইটেল ছাড়া, শুধু ফিগার-ফ্রেম (থাম্বনেইলে বার্ন-ইন সাব খাপ খায় না)
    im = cf.fig_frame(t, scale=2.55, cam=dict(zoom=1.0, y=0)).convert("RGBA")
    im = sk.grade(im, cold=-0.10, contrast=1.07, sat=1.04)
    im = sk.vignette(im, 0.34)
    im = sk.grain(im, seed=int(t * 24) + 5, amount=3.2).convert("RGBA")

    # উপরে টাইটেলের জন্য গাঢ় গ্রেডিয়েন্ট, নিচে হালকা
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(760):
        a = int(232 * (1 - i / 760) ** 1.45)
        d.line([(0, i), (W, i)], fill=(4, 5, 8, a))
    for i in range(420):
        a = int(196 * (i / 420) ** 1.5)
        d.line([(0, H - 420 + i), (W, H - 420 + i)], fill=(4, 5, 8, a))
    im = Image.alpha_composite(im, lay)

    # ১৮+ ব্যাজ
    d2 = ImageDraw.Draw(im)
    d2.rounded_rectangle([64, 84, 250, 168], 18, fill=(178, 46, 40, 255))
    im.alpha_composite(sk.B().image("১৮+", 48, (255, 246, 240, 255)), (94, 96))

    # টাইটেল
    y = 210
    for ln, col, sz in (("কনফেশন পেজের", (246, 240, 232), 96),
                        ("কুত্তা", (232, 74, 64), 150)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        sh = sk.B().image(ln, sz, (0, 0, 0, 190))
        im.alpha_composite(sh, ((W - img.width) // 2 + 4, y + 5))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.12)

    sub = sk.B().image("পার্ট ১/৩ · টিএসসি ক্যান্টিন, টেবিল ৩", 37, (233, 238, 248, 255))
    sx, sy = (W - sub.width) // 2, y + 30
    pill = Image.new("RGBA", (sub.width + 56, sub.height + 30), (0, 0, 0, 0))
    ImageDraw.Draw(pill).rounded_rectangle(
        [0, 0, pill.width - 1, pill.height - 1], 26, fill=(6, 8, 12, 170))
    im.alpha_composite(pill, (sx - 28, sy - 15))
    im.alpha_composite(sub, (sx, sy))

    # নিচের টিজার
    tz = sk.B().image("কে হাসছিল?", 56, (246, 240, 232, 255))
    tx, ty = (W - tz.width) // 2, H - 190
    band = Image.new("RGBA", (tz.width + 90, tz.height + 34), (0, 0, 0, 0))
    ImageDraw.Draw(band).rounded_rectangle(
        [0, 0, band.width - 1, band.height - 1], 30, fill=(6, 8, 12, 175))
    im.alpha_composite(band, (tx - 45, ty - 17))
    im.alpha_composite(tz, (tx, ty))
    return im.convert("RGB")


if __name__ == "__main__":
    out = os.path.join(BUILD, "conf-thumb.png")
    thumb().save(out)
    print(out)
