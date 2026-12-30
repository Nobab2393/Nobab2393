"""পার্ট ৩-এর থাম্বনেইল — ১০৮০×১৯২০, ১৮+ ব্যাজ, কোনো গালি নেই।

    python3 conf3_thumb.py     # build/conf3-thumb.png
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sk  # noqa: E402
import confession_film3 as F  # noqa: E402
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
    for i in range(900):
        gd.line([(0, H - 900 + i), (W, H - 900 + i)],
                fill=(3, 5, 9, int(252 * min(1.0, i / 300) ** 0.85)))
    im = Image.alpha_composite(im, grad)

    im = F.F2.badge18(im)

    y = 1215
    for ln, col, sz in (("কনফেশন পেজের", (250, 246, 238), 72),
                        ("কুত্তা", F.RED, 134),
                        ("ফাইনাল · পার্ট ৩", (242, 163, 60), 62)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        sh = sk.B().image(ln, sz, (0, 0, 0, 190))
        for dx, dy in ((3, 4), (-3, 4), (3, -2)):
            im.alpha_composite(sh, ((W - img.width) // 2 + dx, y + dy))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.06)

    sub = sk.B().image("সাদিয়া আসলে কে — আজই জানা যাবে", 30, (206, 214, 228, 255))
    im.alpha_composite(sub, ((W - sub.width) // 2, H - 210))
    return im.convert("RGB")


if __name__ == "__main__":
    out = os.path.join(BUILD, "conf3-thumb.png")
    thumb().save(out)
    print(out)
