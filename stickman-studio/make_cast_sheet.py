"""make_cast_sheet.py — ক্যারেক্টার শিট (মাস্টার প্রম্পটের Step 1)।

চরিত্রের কালার, পোশাক, ফেস স্টেট আর ওয়াক সাইকেল এক পেজে।
    python3 make_cast_sheet.py            → build/master-cast-sheet.png
"""

import bntext as B
import sk
from PIL import Image, ImageDraw, ImageFilter

W, H = sk.W, sk.H          # 1080 x 1920


BODY = (238, 242, 250)      # স্টিকম্যানের নিজের রঙ: সাদা লাইন (কালো ইনক আউটলাইন)


def char(shirt, pant, shoe, kurti=0.0, hair=None, cap=False, skin=(198, 190, 178)):
    """ফিগার সাদা-কালো (সাদা লাইন) · পোশাক বাস্তব রঙের — কালার আইডেন্টিটি এখন জামার রঙে।"""
    return dict(col=BODY, cap=cap, skin=skin, hair=hair,
                dress=dict(shirt=shirt, pant=pant, shoe=shoe, kurti=kurti))


# পোশাকের রঙ বাস্তব (navy shirt, indigo denim, ox-blood, olive, khaki, charcoal...)
CAST6 = [
    ("হিরো",  char((42, 71, 108), (44, 54, 78), (48, 36, 30), cap=False,
                   skin=(199, 176, 152)), "#2A476C", "নেভি শার্ট · ইন্ডিগো জিন্স"),
    ("ভিলেন", char((143, 45, 45), (38, 40, 48), (26, 24, 26),
                   skin=(178, 150, 128)), "#8F2D2D", "ব্রিক-রেড শার্ট · কালো প্যান্ট"),
    ("বন্ধু",  char((74, 93, 58), (108, 99, 80), (58, 44, 31), cap=False,
                   skin=(206, 182, 156)), "#4A5D3A", "অলিভ শার্ট · খাকি প্যান্ট"),
    ("সহচর",  char((168, 123, 69), (58, 60, 66), (44, 34, 27), kurti=0.55,
                   skin=(190, 158, 124)), "#A87B45", "মাস্টার্ড পাঞ্জাবি · চারকোল"),
    ("সহচরী", char((142, 81, 99), (52, 50, 62), (36, 28, 30), kurti=0.9,
                   hair="long", skin=(212, 186, 164)), "#8E5163", "প্লাম কুর্তি · ডার্ক ট্রাউজার"),
    ("অতিথি", char((185, 192, 201), (72, 76, 84), (30, 30, 34), cap=False,
                   skin=(196, 178, 158)), "#B9C0C9", "লাইট-গ্রে শার্ট · স্লেট প্যান্ট"),
]

FACE = [("স্বাভাবিক", dict()), ("পলক", dict(eyes=0.0)), ("আধা-চোখ", dict(eyes=0.5)),
        ("হাসি", dict(mouth=0.35, mood=0.9)), ("ভয়", dict(mouth=0.75, mood=-0.7, brow=-0.75)),
        ("রাগ", dict(mouth=0.3, mood=-0.9, brow=0.95, turn=0.3)),
        ("কথা", dict(mouth=0.62)), ("চমক", dict(mouth=0.95, mood=-0.2, brow=-0.5))]

WALK = [("CONTACT", 0.0), ("DOWN", 0.25), ("PASSING", 0.5), ("UP", 0.75), ("CONTACT", 1.0)]


def stage():
    """সিনেমাটিক ব্যাকগ্রাউন্ড: কী-লাইট গ্লো + কুয়াশা + গ্রেড + গ্রেইন + ভিনিয়েট।"""
    im = Image.new("RGBA", (W, H), (10, 12, 18, 255))
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(10 + 12 * u), int(12 + 14 * u), int(18 + 20 * u), 255))
    glow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(glow).ellipse([-500, -420, 780, 720], fill=110)
    glow = glow.filter(ImageFilter.GaussianBlur(190))
    im.alpha_composite(Image.merge("RGBA", (*Image.new("RGB", (W, H), (58, 96, 140)).split(), glow)))
    for y0, a in ((230, 32), (540, 24), (1230, 28)):
        f = Image.new("L", (W, H), 0)
        ImageDraw.Draw(f).ellipse([-200, y0, W + 200, y0 + 190], fill=a)
        im.alpha_composite(Image.merge("RGBA", (*Image.new("RGB", (W, H), (120, 150, 190)).split(),
                                            f.filter(ImageFilter.GaussianBlur(80)))))
    return im


def main():
    base = stage()

    def put(ch, x, ground, sc, rim=(150, 205, 255)):
        p = dict(sk.STAND, x=x, turn=0.0)
        lay, mask, feet = sk.figure(p, ch, ground=ground, scale=sc)
        sk.shadow(base, x, feet + 3, w=175 * sc, h=26 * sc, a=150)
        sk.rim_light(lay, mask, col=rim, d=(7, -9), blur=2.4, amt=0.8)
        base.alpha_composite(lay)

    for i, (role, ch, hx, gl) in enumerate(CAST6):
        put(ch, 150 + i * 156, 640, 0.76)

    for i, (lab, kw) in enumerate(FACE):
        cx = 165 + (i % 4) * 250
        cy = 958 + (i // 4) * 252
        base.alpha_composite(sk.face_tile(180, CAST6[0][1], **kw), (int(cx - 90), int(cy - 90)))

    for i, (lab, ph) in enumerate(WALK):
        x = 150 + i * 195
        p = sk.walk(ph)
        p.update(x=x, turn=0.9)
        lay, mask, feet = sk.figure(p, CAST6[0][1], ground=1650, scale=0.42)
        sk.shadow(base, x, feet + 3, w=115, h=18, a=140)
        sk.rim_light(lay, mask, col=(150, 205, 255), d=(5, -6), blur=1.8, amt=0.8)
        base.alpha_composite(lay)

    base = sk.grain(sk.grade(base.convert("RGB"), cold=0.85, lift=(2, -2, 7),
                             contrast=1.05, sat=0.98), seed=7, amount=3.0)
    base = sk.vignette(base, 0.42)
    d = ImageDraw.Draw(base)

    B.draw(base, (W / 2, 84), "ক্যারেক্টার শিট", 66, (255, 255, 255), 700, anchor="mm")
    B.draw(base, (W / 2, 152), "ফিগার সাদা-কালো (সাদা লাইন · কালো ইনক) · পোশাক বাস্তব রঙের · আইডেন্টিটি জামায় লক", 25,
           (176, 190, 212), 500, anchor="mm")

    for i, (role, ch, hx, gl) in enumerate(CAST6):
        x = 150 + i * 156
        B.draw(base, (x, 676), role, 29, (236, 241, 249), 700, anchor="ma")
        d.rectangle([x - 24, 714, x + 24, 726], fill=tuple(ch["dress"]["shirt"]))
        B.draw(base, (x, 760), hx, 19, (150, 162, 182), 500, anchor="ma")

    d.line([(60, 812), (W - 60, 812)], fill=(46, 54, 70), width=2)
    B.draw(base, (60, 838), "ফেস স্টেট — চোখ, ভুরু, মুখ", 27, (232, 238, 248), 700, anchor="la")
    for i, (lab, kw) in enumerate(FACE):
        cx = 165 + (i % 4) * 250
        cy = 958 + (i // 4) * 252
        B.draw(base, (cx, cy + 100), lab, 25, (206, 216, 232), 600, anchor="ma")

    d.line([(60, 1345), (W - 60, 1345)], fill=(46, 54, 70), width=2)
    B.draw(base, (60, 1360), "ওয়াক সাইকেল — পা প্লান্ট, বডি বব, উল্টো হাত দোলা", 26,
           (232, 238, 248), 700, anchor="la")
    for i, (lab, ph) in enumerate(WALK):
        B.draw(base, (150 + i * 195, 1682), lab, 19, (150, 162, 182), 600, anchor="ma")

    B.draw(base, (W / 2, 1750), "মোশন টেস্টে এই শিট + পোশাক লক · প্লেট ও গ্রেড সিন-ভিত্তিক", 24,
           (150, 162, 182), 500, anchor="ma")
    out = "build/master-cast-sheet.png"
    base.save(out)
    print("saved", out)


if __name__ == "__main__":
    main()
