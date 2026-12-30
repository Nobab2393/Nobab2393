"""পুতুলের শিট — ৪ চরিত্র × ৩ পোজ + জয়েন্টের ডায়াগ্রাম।

    python3 sheet.py       # build/puppet-sheet.png, build/puppet-joints.png
"""

import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
import rig                      # noqa: E402
import btext                    # noqa: E402

BUILD = os.path.join(HERE, "build")
CREAM = (247, 241, 230)
INK = (54, 41, 33)
SOFT = (150, 124, 100)


def stage(w, h, col=CREAM):
    im = Image.new("RGBA", (w, h), col + (255,))
    d = ImageDraw.Draw(im)
    d.rectangle([0, int(h * 0.80), w, h], fill=(240, 231, 216, 255))
    d.line([(0, int(h * 0.80)), (w, int(h * 0.80))], fill=(214, 198, 178, 255), width=3)
    return im


def sheet():
    names = [("arif", "আরিফ"), ("sikdar", "সিকদার"), ("baba", "বাবা"), ("young", "কিশোর")]
    poses = [("stand", "দাঁড়ানো"), ("walk1", "হাঁটা"), ("wave", "হাত নাড়া")]
    TW, TH = 380, 560
    head, pad = 120, 14
    W = pad + len(poses) * (TW + pad)
    H = head + len(names) * (TH + pad) + pad
    im = stage(W, H)
    B = btext.B()
    B.draw(im, (pad + 4, 26), "পুতুল চরিত্র — জয়েন্টসহ", 46, color=INK + (255,), anchor="lt")
    B.draw(im, (W - pad, 40), "৪ চরিত্র · ৩ পোজ · একই রিগ", 24, color=SOFT + (255,), anchor="rt")
    for j, (_, label) in enumerate(poses):
        B.draw(im, (pad + j * (TW + pad) + TW // 2, 86), label, 22,
               color=SOFT + (255,), anchor="mt")
    for i, (name, label) in enumerate(names):
        y0 = head + i * (TH + pad)
        for j, (pose, _) in enumerate(poses):
            f = rig.draw(name, 470, rig.P[pose], blink=0.0, smile=0.55)
            s = min(1.0, (TH - 18) / f.height)
            f = f.resize((max(2, int(f.width * s)), max(2, int(f.height * s))), Image.LANCZOS)
            x = pad + j * (TW + pad) + (TW - f.width) // 2
            im.alpha_composite(f, (x, y0 + TH - f.height - 6))
        B.draw(im, (pad + 6, y0 + 4), label, 24, color=INK + (255,), anchor="lt")
    out = os.path.join(BUILD, "puppet-sheet.png")
    im.convert("RGB").save(out)
    print(out, im.size)


def joints():
    """একটা পুতুল + জয়েন্টের পিন + বাংলা লেবেল।"""
    pose = dict(aL=34, eL=48, aR=-46, eR=22, hL=16, kL=-10, hR=-12, kR=-6, neck=-4)
    W, H = 900, 1060
    im = stage(W, H)
    f, tmap, J = rig.draw("arif", 700, pose, blink=0.0, smile=0.5, want_map=True)
    ox, oy = (W - f.width) // 2, 96
    im.alpha_composite(f, (ox, oy))
    B = btext.B()
    B.draw(im, (24, 20), "জয়েন্ট ম্যাপ", 42, color=INK + (255,), anchor="lt")
    B.draw(im, (W - 24, 34), "পিন = ঘোরার অক্ষ", 22, color=SOFT + (255,), anchor="rt")
    d = ImageDraw.Draw(im)
    labels = [("গলা", "neck", 1), ("কাঁধ", "shL", -1), ("কনুই", "elbL", -1),
              ("কব্জি", "wrL", -1), ("কোমর", "hipR", 1), ("হাঁটু", "kneeR", 1),
              ("গোড়ালি", "ankR", 1)]
    for text, key, sx in labels:
        px, py = tmap(J[key])
        px, py = ox + px, oy + py
        tx = px + sx * 132
        d.line([(px + sx * 16, py), (tx, py)], fill=SOFT + (255,), width=2)
        B.draw(im, (tx + (6 if sx > 0 else -6), py - 15), text, 27,
               color=INK + (255,), anchor="lt" if sx > 0 else "rt")
    out = os.path.join(BUILD, "puppet-joints.png")
    im.convert("RGB").save(out)
    print(out, im.size)


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    sheet()
    joints()
