#!/usr/bin/env python3
"""লোহার কলার — থাম্বনেইল (1080×1920): ফ্রেম + গ্রেডিয়েন্ট + বাংলা টাইটেল/ব্যাজ।"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "src"))
sys.path.insert(0, os.path.join(os.path.dirname(ROOT), "stickman-studio"))
import bntext  # noqa: E402

W, H = 1080, 1920


def txt(canvas, s, size, color, cx, cy, weight=850, blur=10):
    w = bntext.width(s, size, weight=weight)
    im = bntext.render(s, size, color, weight=weight)
    sh = im.filter(ImageFilter.GaussianBlur(blur))
    black = Image.new("RGBA", sh.size, (6, 4, 10, 255))
    black.putalpha(sh.split()[-1])
    canvas.alpha_composite(black, (int(cx - w / 2) + 3, int(cy - im.height / 2) + 6))
    canvas.alpha_composite(im, (int(cx - w / 2), int(cy - im.height / 2)))
    return w


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "build", "thumb-src.png")
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "lohar-collar-thumb.png")
    frame = Image.open(src).convert("RGB").convert("RGBA")

    grad = Image.new("L", (1, H), 0)
    d = ImageDraw.Draw(grad)
    for y in range(H):
        a = 0
        if y < 420:
            a = int(205 * (1 - y / 420) ** 1.3)
        elif y > H - 620:
            a = int(225 * ((y - (H - 620)) / 620) ** 1.1)
        d.point((0, y), a)
    dark = Image.new("RGBA", (W, H), (5, 4, 9, 255))
    dark.putalpha(grad.resize((W, H)))
    frame = Image.alpha_composite(frame, dark)

    dd = ImageDraw.Draw(frame)
    # লাল রিবন-ব্যান্ড
    dd.rounded_rectangle([64, 120, W - 64, 250], radius=14, fill=(178, 20, 30, 236))
    txt(frame, "লোহার কলার", 74, (255, 255, 255), W / 2, 186)
    txt(frame, "৪৫ সেকেন্ডের অ্যানিমে থ্রিলার", 50, (255, 214, 74), W / 2, 306)

    txt(frame, "গলার চামড়া", 96, (255, 255, 255), W / 2, H - 470)
    txt(frame, "কাটবে?", 112, (255, 58, 78), W / 2, H - 348)
    txt(frame, "৪৫ সেকেন্ডে বাঁচবে?", 58, (255, 255, 255), W / 2, H - 232)

    bn = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    badge = ("পার্ট ১ · %d সেকেন্ড" % 45).translate(bn)
    bw = bntext.width(badge, 44, weight=800)
    dd.rounded_rectangle([W / 2 - bw / 2 - 46, H - 168, W / 2 + bw / 2 + 46, H - 74],
                         radius=18, fill=(20, 14, 26, 235), outline=(255, 58, 78, 255), width=3)
    im = bntext.render(badge, 44, (255, 255, 255), weight=800)
    frame.alpha_composite(im, (int(W / 2 - bw / 2), H - 145))

    frame.convert("RGB").save(out, quality=92)
    print("thumb", out)


if __name__ == "__main__":
    main()
