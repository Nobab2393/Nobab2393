#!/usr/bin/env python3
"""থাম্বনেইল — সাবটাইটেল ছাড়া ফ্রেম + হুক/টাইটেল/ব্যাজ (1080×1920)।"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "src"))
sys.path.insert(0, os.path.join(os.path.dirname(ROOT), "stickman-studio"))
import bntext  # noqa: E402
import scene  # noqa: E402

TL = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
DUR = TL["duration"]
W, H = 1080, 1920


def txt(canvas, s, size, color, cx, cy, weight=850, blur=8):
    w = bntext.width(s, size, weight=weight)
    im = bntext.render(s, size, color, weight=weight)
    sh = im.filter(ImageFilter.GaussianBlur(blur))
    black = Image.new("RGBA", sh.size, (8, 6, 12, 255))
    black.putalpha(sh.split()[-1])
    canvas.alpha_composite(black, (int(cx - w / 2) + 3, int(cy - im.height / 2) + 5))
    canvas.alpha_composite(im, (int(cx - w / 2), int(cy - im.height / 2)))
    return w


def main():
    t = float(sys.argv[1]) if len(sys.argv) > 1 else 10.2
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "dora-ben-thumb.png")
    frame = scene.render(t, subs=False).convert("RGB").convert("RGBA")

    # নিচে-উপরে হালকা অন্ধকার গ্রেডেন্ট (টেক্সট পড়ার জন্য)
    grad = Image.new("L", (1, H), 0)
    d = ImageDraw.Draw(grad)
    for y in range(H):
        a = 0
        if y < 360:
            a = int(150 * (1 - y / 360))
        elif y > H - 520:
            a = int(215 * ((y - (H - 520)) / 520) ** 1.2)
        d.point((0, y), a)
    dark = Image.new("RGBA", (W, H), (6, 4, 10, 255))
    dark.putalpha(grad.resize((W, H)))
    frame = Image.alpha_composite(frame, dark)

    txt(frame, "ডোরেমন বনাম বেন টেন", 82, (255, 255, 255), W / 2, 190)
    txt(frame, "ছাদে ভয়ংকর লড়াই!", 54, (255, 210, 63), W / 2, 282)
    txt(frame, "জিতবে কে?", 104, (255, 255, 255), W / 2, 1470)
    txt(frame, "ডোরেমন নাকি বেন?", 76, (57, 255, 106), W / 2, 1580)

    bn = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    badge = ("%d সেকেন্ড · What-If" % int(round(DUR))).translate(bn)
    bw = bntext.width(badge, 46, weight=800)
    dd = ImageDraw.Draw(frame)
    dd.rounded_rectangle([W / 2 - bw / 2 - 48, 1680, W / 2 + bw / 2 + 48, 1782],
                         radius=16, fill=(180, 20, 30, 245))
    im = bntext.render(badge, 46, (255, 255, 255), weight=800)
    frame.alpha_composite(im, (int(W / 2 - bw / 2), 1700))

    frame.convert("RGB").save(out, quality=92)
    print("thumb", out)


if __name__ == "__main__":
    main()
