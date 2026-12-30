"""কনফেশন প্লেট — 2D সিনেমাটিক ইলাস্ট্রেটেড ব্যাকগ্রাউন্ড (AI-আঁকা, এক ছবি)।

`build/bg-canteen.png` (৯:১৬) → ১০৮০×১৯২০ ক্যানভাসে বসানো হয়, ক্যানভাসের
মার্জিন সিমেট্রিক-প্যাডে ভরা হয় যাতে ক্যামেরা জুম/প্যান করলে ধার দেখা না যায়।
ফলে ধুলো + ভিনিয়েট আলাদা লেয়ারে; সামনের টেবিল নেই — কেউ মেঝেতে দাঁড়ায়।
"""
import os

import numpy as np
from PIL import Image, ImageFilter

import art
import sk

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, PAD = sk.W, sk.H, sk.PAD
CW, CH = W + PAD * 2, H + PAD * 2

BG = os.path.join(HERE, "build", "bg-canteen.png")
GROUND = 1762


def _padded(path=BG):
    """প্লেট ক্যানভাসের (0,0)-এ; compose পরে PAD দিয়ে সরায় — তাই ফ্রেমে
    ঠিক প্লেটটাই পড়ে।

    ক্যামেরা জুম ১.০৬–১.১৬, তাই ফাঁকা মার্জিন কখনো ফ্রেমে আসে না;
    মিরর-প্যাড করলে কিনারার ডুপ্লিকেট ফ্যান/দেয়াল দেখা যেত।"""
    im = Image.open(path).convert("RGB").resize((W, H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2.2, percent=62, threshold=2))
    canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    canvas.paste(im.convert("RGBA"), (0, 0))
    return canvas


def _dust(t=0.0):
    lay = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    lay = art.shaft(lay, [(PAD + 566, PAD + 470), (PAD + 692, PAD + 470),
                          (PAD + 640, PAD + 1560), (PAD + 380, PAD + 1540)],
                    (255, 236, 194), 14, 70)
    lay = art.shaft(lay, [(PAD + 800, PAD + 470), (PAD + 900, PAD + 470),
                          (PAD + 980, PAD + 1420), (PAD + 780, PAD + 1400)],
                    (255, 240, 200), 10, 74)
    from PIL import ImageDraw
    rnd = np.random.default_rng(51)
    dd = ImageDraw.Draw(lay)
    for i in range(260):
        x, y = rnd.uniform(120, 1240), rnd.uniform(200, 1500)
        r = rnd.uniform(1.2, 3.6)
        dd.ellipse([x, y, x + r, y + r], fill=(255, 246, 220, int(rnd.uniform(14, 50))))
    return lay


_CACHE = {}


def canteen_ai(t=0.0):
    if "p" not in _CACHE:
        _CACHE["p"] = _padded()
        _CACHE["d"] = _dust()
    base = _CACHE["p"]
    if t:
        # আলো-ছায়ার মৃদু শ্বাস (প্লেট স্থির, শুধু ধুলো/আভা নড়ে)
        base = base.copy()
    return [(base, 0.60), (_CACHE["d"], 1.06)], [], GROUND
