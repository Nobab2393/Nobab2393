"""confession — “কনফেশন পেজের কুত্তা” (পার্ট ১/৩): চরিত্র-শিট + কাস্ট।

    python3 confession.py --sheet     # build/confession-sheet.png

কাস্ট (রঙ-আইডি লক করা, কোনো পর্বে বদলাবে না):
    আরিফ #4E9EFF (নীল) · রাফি #F2A33C (কমলা) · তানিয়া #E84A80 (গোলাপি) · নুসরাত #5CCE84 (সবুজ)
"""

import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sk  # noqa: E402

BUILD = os.path.join(HERE, "build")
SW, SH = 1440, 2400
BG = (8, 10, 15)
INK = (236, 240, 248)
DIM = (150, 162, 180)

CAST = {
    "arif": dict(name="আরিফ", col=(78, 158, 255), cap=False, skin=(198, 208, 226),
                 dress=dict(shirt=(58, 120, 198), pant=(38, 44, 62)),
                 role="ন্যারেটর · যার গার্লফ্রেন্ড আছে",
                 tag="চারজনের মধ্যে একমাত্র ছেলে, যে নিজেকেই সন্দেহ করে"),
    "rafi": dict(name="রাফি", col=(242, 163, 60), cap=True, skin=(206, 190, 168),
                 dress=dict(shirt=(206, 126, 34), pant=(46, 41, 36)),
                 role="‘ভাই, আমি লয়াল’",
                 tag="সিঙ্গারা ভাগ করার সময়ও চুরি করে"),
    "tanya": dict(name="তানিয়া", col=(232, 74, 128), cap=False, hair="long",
                  skin=(210, 178, 168),
                  dress=dict(shirt=(198, 54, 106), pant=(52, 44, 66), kurti=1.0),
                  role="মুখে ড্রেন, বুকে সোনা",
                  tag="প্রথমে কথা বলে, পরে ভাবে — যদি ভাবে"),
    "nusrat": dict(name="নুসরাত", col=(92, 206, 132), cap=False, hair="bun",
                   skin=(198, 194, 178),
                   dress=dict(shirt=(46, 154, 100), pant=(40, 46, 60), kurti=1.0),
                   role="ঠান্ডা মাথা",
                   tag="সবার সিক্রেট জানে, নিজেরটা কাউকে বলে না"),
}

FACES = [("স্বাভাবিক", dict()), ("পলক", dict(eyes=0.0)),
         ("কথা", dict(mouth=0.7)), ("ফাজলামি", dict(mood=0.55, mouth=0.4)),
         ("রাগ", dict(brow=-0.9, mood=-0.7, mouth=0.2)),
         ("আঁতকে", dict(brow=1.0, mood=0.0, mouth=0.95, eyes=1.0))]


def txt(base, text, size, xy, col=INK):
    im = sk.B().image(text, size, tuple(col) + (255,))
    base.alpha_composite(im, (int(xy[0]), int(xy[1])))
    return im


def backdrop():
    im = Image.new("RGBA", (SW, SH), BG + (255,))
    d = ImageDraw.Draw(im)
    for i in range(SH):
        u = i / SH
        d.line([(0, i), (SW, i)], fill=(int(10 + 8 * (1 - u)), int(12 + 10 * (1 - u)),
                                        int(18 + 14 * (1 - u)), 255))
    for x in range(0, SW, 60):
        d.line([(x, 0), (x, SH)], fill=(255, 255, 255, 4))
    for y in range(0, SH, 60):
        d.line([(0, y), (SW, y)], fill=(255, 255, 255, 4))
    gl = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([-300, -560, 980, 700], fill=(120, 170, 235, 34))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(160)))
    return im


def fig_crop(ch, scale=0.98, **kw):
    p = sk.add(sk.STAND, dict(x=540, **kw))
    lay, mask, feet = sk.figure(p, ch, ground=1500, scale=scale)
    bb = lay.getbbox()
    return lay.crop((max(0, bb[0] - 10), max(0, bb[1] - 10),
                     min(sk.W, bb[2] + 10), min(sk.H, bb[3] + 10)))


def sheet(out):
    im = backdrop()
    d = ImageDraw.Draw(im)
    txt(im, "কনফেশন পেজের কুত্তা", 66, (78, 54))
    txt(im, "চরিত্র-শিট · পার্ট ১/৩ · ২ মিনিট · ১০৮০×১৯২০ · ২৪ fps", 30, (80, 138), DIM)
    d.line([(78, 196), (SW - 78, 196)], fill=(58, 72, 94, 255), width=2)

    y0 = 232
    card_h = 392
    for i, (key, ch) in enumerate(CAST.items()):
        col = tuple(ch["col"])
        top = y0 + i * card_h
        d.rounded_rectangle([78, top, SW - 78, top + card_h - 18], 18,
                            fill=(14, 17, 23, 255), outline=(34, 42, 56, 255), width=2)
        d.rounded_rectangle([78, top, 92, top + card_h - 18], 6, fill=col + (255,))
        fig = fig_crop(ch, 0.95, turn=0.06, la_u=10, la_f=26, ra_u=-7, ra_f=16)
        fh = min(fig.height, 320)
        fig = fig.resize((int(fig.width * fh / fig.height), fh), Image.LANCZOS)
        im.alpha_composite(fig, (148, top + 30))
        tx = 148 + fig.width + 34
        txt(im, ch["name"], 44, (tx, top + 28), col)
        txt(im, ch["role"], 26, (tx, top + 86), INK)
        txt(im, ch["tag"], 22, (tx, top + 124), DIM)
        txt(im, "#%02X%02X%02X" % col, 22, (tx, top + 160), DIM)
        txt(im, "১০০% আড্ডা-কণ্ঠ, রাগ নয়", 20, (tx, top + 196), DIM)
        fx = SW - 78 - 6 * 112
        for j, (label, kw) in enumerate(FACES):
            tile = sk.face_tile(100, ch, **kw)
            im.alpha_composite(tile, (fx + j * 112, top + 150))
            lab = sk.B().image(label, 19, tuple(DIM) + (255,))
            im.alpha_composite(lab, (fx + j * 112 + (100 - lab.width) // 2, top + 258))

    top = y0 + 4 * card_h + 8
    d.line([(78, top), (SW - 78, top)], fill=(58, 72, 94, 255), width=2)
    txt(im, "হাঁটার সাইকেল — আরিফ", 36, (78, top + 22))
    txt(im, "CONTACT · DOWN · PASSING · UP", 22, (78, top + 70), DIM)
    for j, (ph, name) in enumerate([(0.0, "CONTACT"), (0.13, "DOWN"),
                                    (0.30, "PASSING"), (0.42, "UP")]):
        p = sk.walk(ph, stride=0.95)
        p.update(x=520, turn=0.3)
        lay, mask, feet = sk.figure(p, CAST["arif"], ground=1500, scale=0.56)
        bb = lay.getbbox()
        crop = lay.crop((bb[0] - 8, bb[1] - 8, bb[2] + 8, bb[3] + 8))
        im.alpha_composite(crop, (96 + j * 320, top + 104))
        lab = sk.B().image(name, 21, tuple(DIM) + (255,))
        im.alpha_composite(lab, (96 + j * 320 + 50, top + 104 + 286))
    txt(im, "রঙ-আইডি লক: পর্ব ২ ও ৩-তেও একই রঙ, একই চেহারা · চুল/ক্যাপ আলাদা করে চেনা যায়", 22,
        (78, SH - 56), DIM)

    im.convert("RGB").save(out)
    return im.size


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    if "--sheet" in sys.argv or len(sys.argv) == 1:
        print(sheet(os.path.join(BUILD, "confession-sheet.png")))
