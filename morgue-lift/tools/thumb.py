#!/usr/bin/env python3
"""থাম্বনেইল — সাবটাইটেল ছাড়া স্টিল + হুক টেক্সট + টাইটেল + ব্যাজ (1080×1920)।"""
import io
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(os.path.dirname(ROOT), "stickman-studio"))
import bntext  # noqa: E402

from make_video import post_fx  # noqa: E402

TL = json.load(open(os.path.join(ROOT, "src", "lib", "timeline.json")))
TOTAL = float(TL["total"])


def still(t):
    png = subprocess.run(["node", os.path.join(HERE, "stills.cjs"), str(t), "nosub"],
                         capture_output=True, cwd=ROOT).stdout
    return Image.open(io.BytesIO(png)).convert("RGBA")


def vgrad(w, h, top_a, bot_a, frac):
    g = Image.new("L", (1, h))
    d = ImageDraw.Draw(g)
    n = int(h * frac)
    for y in range(h):
        if y < n:
            a = int(top_a * (1 - y / n) ** 1.5)
        elif y > h - n:
            a = int(bot_a * ((y - (h - n)) / n) ** 1.3)
        else:
            a = 0
        d.point((0, y), a)
    return g.resize((w, h))


def main():
    t = float(sys.argv[1]) if len(sys.argv) > 1 else 76.2
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "morgue-lift-thumb.png")
    W, H = 1080, 1920

    base = post_fx(still(t), t).convert("RGB")
    # ঠান্ডা নীল-সবুজ গ্রেড, ভয়ের মুড
    arr = np.asarray(base, dtype=np.int16)
    arr[..., 0] = np.clip(arr[..., 0] * 0.94, 0, 255)
    arr[..., 2] = np.clip(arr[..., 2] * 1.10 + 4, 0, 255)
    base = Image.fromarray(arr.astype(np.uint8), "RGB").convert("RGBA")

    dark = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    dark.putalpha(vgrad(W, H, 210, 240, 0.42))
    base = Image.alpha_composite(base, dark)

    txt = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    # টপ হুক
    hook = "লিফটে সায়ান একা...\nতাহলে ৩ নম্বর কে?!"
    y = 118
    for line in hook.split("\n"):
        w = bntext.width(line, 62)
        img = bntext.render(line, 62, (250, 204, 21), weight=800)
        shadow = img.filter(ImageFilter.GaussianBlur(6))
        txt.alpha_composite(shadow, (int(W / 2 - w / 2), y + 4))
        txt.alpha_composite(img, (int(W / 2 - w / 2), y))
        y += 78

    # টাইটেল (নিচে)
    title = "মর্গের লিফটে"
    sub = "৩ নম্বর যাত্রী"
    tw = bntext.width(title, 96)
    timg = bntext.render(title, 96, (255, 255, 255), weight=850)
    txt.alpha_composite(timg.filter(ImageFilter.GaussianBlur(9)), (int(W / 2 - tw / 2) + 2, 1472))
    txt.alpha_composite(timg, (int(W / 2 - tw / 2), 1470))

    sw = bntext.width(sub, 108)
    simg = bntext.render(sub, 108, (239, 68, 68), weight=850)
    txt.alpha_composite(simg.filter(ImageFilter.GaussianBlur(10)), (int(W / 2 - sw / 2) + 2, 1596))
    txt.alpha_composite(simg, (int(W / 2 - sw / 2), 1594))

    # লাল ব্যাজ
    mins, secs = divmod(int(round(TOTAL)), 60)
    bn = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    badge = ("%d মিনিট %d সেকেন্ড · পার্ট ১" % (mins, secs)).translate(bn)
    bw = bntext.width(badge, 50)
    box_w, box_h = int(bw + 96), 104
    bx, by = int(W / 2 - box_w / 2), 1746
    d = ImageDraw.Draw(txt)
    d.rounded_rectangle([bx, by, bx + box_w, by + box_h], radius=16, fill=(190, 18, 34, 255))
    bimg = bntext.render(badge, 50, (255, 255, 255), weight=800)
    txt.alpha_composite(bimg, (int(W / 2 - bw / 2), by + 24))

    out_img = Image.alpha_composite(base, txt).convert("RGB")
    out_img.save(out, quality=92)
    print("thumb", out, out_img.size)


if __name__ == "__main__":
    main()
