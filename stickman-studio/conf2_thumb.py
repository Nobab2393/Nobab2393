"""পার্ট ২-এর থাম্বনেইল — ১০৮০×১৯২০, ১৮+ ব্যাজ, কোনো গালি নেই।

    python3 conf2_thumb.py     # build/conf2-thumb.png
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sk  # noqa: E402
import confession_film2 as F  # noqa: E402
from confession import CAST  # noqa: E402

W, H = sk.W, sk.H
BUILD = F.BUILD


def thumb():
    # চারজন টেবিলে, সামনে ঝুঁকে — গালি ছাড়া, শুধু চেহারা
    xs = {"arif": 190, "rafi": 420, "tanya": 660, "nusrat": 890}
    faces = {k: dict(brow=0.55, mouth=0.25, eyes=1.0, mood=-0.1) for k in CAST}
    base = F.CF.fig_frame(4.0, xs=xs, scale=2.06, cam=dict(zoom=1.18), faces=faces)
    base = sk.grade(base.convert("RGB"), cold=-0.10, contrast=1.12, sat=1.06)
    base = sk.vignette(base, 0.44)
    im = base.convert("RGBA")

    # নিচে গাঢ় ব্যান্ড
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for i in range(560):
        gd.line([(0, H - 560 + i), (W, H - 560 + i)],
                fill=(4, 6, 10, int(226 * (i / 560) ** 1.2)))
    im = Image.alpha_composite(im, grad)

    im = F.badge18(im)

    y = 1330
    for ln, col, sz in (("কনফেশন পেজের", (246, 240, 232), 76),
                        ("কুত্তা", F.RED, 128),
                        ("পার্ট ২", (242, 163, 60), 84)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.10)

    sub = sk.B().image("সবার ফোন উপুড় · একটা সিঙ্গারা গায়েব", 30, (176, 186, 204, 255))
    im.alpha_composite(sub, ((W - sub.width) // 2, H - 210))
    return im.convert("RGB")


if __name__ == "__main__":
    out = os.path.join(BUILD, "conf2-thumb.png")
    thumb().save(out)
    print(out)
