"""dd_bg.py — "What If: Doomsday" flat cel backgrounds (1080x1920).

Every plate is drawn procedurally: flat fills, bold ink outlines, ONE hard
shadow per surface.  No painted stills, no Ken Burns.
"""
import math
import random

from PIL import Image, ImageDraw, ImageFilter

import bntext as B

W, H = 1080, 1920
INK = (26, 22, 30)


def dark(c, k=0.72):
    return tuple(int(v * k) for v in c[:3])


def canvas(c):
    return Image.new("RGB", (W, H), c)


def sr(d, box, fill, ow=7, sh=(10, 12)):
    """hard-shadow rect"""
    x0, y0, x1, y1 = box
    d.rectangle([x0 + sh[0], y0 + sh[1], x1 + sh[0], y1 + sh[1]], fill=dark(fill))
    d.rectangle(box, fill=fill, outline=INK, width=ow)


def se(d, box, fill, ow=7, sh=(9, 11)):
    x0, y0, x1, y1 = box
    d.ellipse([x0 + sh[0], y0 + sh[1], x1 + sh[0], y1 + sh[1]], fill=dark(fill))
    d.ellipse(box, fill=fill, outline=INK, width=ow)


def sp(d, pts, fill, ow=7, sh=(10, 12)):
    d.polygon([(x + sh[0], y + sh[1]) for x, y in pts], fill=dark(fill))
    d.polygon(pts, fill=fill, outline=INK, width=ow)


def line(d, pts, c=INK, wid=6):
    d.line(pts, fill=c, width=wid, joint="curve")


def vignette(im, k=0.55):
    m = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(m)
    md.ellipse([-W * 0.35, -H * 0.22, W * 1.35, H * 1.20], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(160))
    dark_im = Image.new("RGB", (W, H), (0, 0, 0))
    im.paste(Image.composite(im, dark_im, m.point(lambda v: int(255 - (255 - v) * k))), (0, 0))
    return im


# ------------------------------------------------------------------ 1. HOOK
def bg_void():
    """কালো; মাটিতে ভাঙা ব্যাজ, উপরে এক চিলতে আলো।"""
    im = canvas((11, 9, 14))
    glow = Image.new("RGB", (W, H), (11, 9, 14))
    gd = ImageDraw.Draw(glow)
    for i in range(24):
        r = 520 - i * 20
        v = 12 + i
        gd.ellipse([540 - r, 1180 - r * 0.5, 540 + r, 1180 + r * 0.5], fill=(v, v - 3, v + 2))
    im = glow.filter(ImageFilter.GaussianBlur(60))
    d = ImageDraw.Draw(im)
    # মেঝে
    d.polygon([(0, 1400), (W, 1400), (W, H), (0, H)], fill=(22, 19, 24), outline=INK, width=8)
    d.line([(0, 1400), (W, 1400)], fill=(52, 45, 52), width=6)
    # ভাঙা ব্যাজ (গোল ধাতব প্লেট, ফাটা)
    cx, cy = 540, 1580
    pool = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(pool).ellipse([cx - 420, cy - 150, cx + 420, cy + 190], fill=(60, 56, 58))
    im = Image.blend(im, Image.blend(im, pool.filter(ImageFilter.GaussianBlur(70)), 0.85), 1.0)
    d = ImageDraw.Draw(im)
    se(d, [cx - 240, cy - 120, cx + 240, cy + 120], (186, 190, 200), ow=9, sh=(18, 12))
    se(d, [cx - 176, cy - 84, cx + 176, cy + 84], (118, 124, 140), ow=7, sh=(10, 8))
    # ভেতরের তারা (ব্র্যান্ড নয়, সাধারণ তারা)
    star = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        r = 92 if i % 2 == 0 else 38
        star.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r * 0.98))
    sp(d, star, (238, 240, 248), ow=6, sh=(6, 6))
    # ফাটল
    line(d, [(cx - 210, cy - 34), (cx - 84, cy + 8), (cx - 14, cy - 42), (cx + 96, cy + 16)], (18, 16, 22), 8)
    line(d, [(cx + 20, cy + 60), (cx + 96, cy + 44), (cx + 168, cy + 76)], (18, 16, 22), 6)
    # ব্যাজের নিচে আলোর পুল (একটাই হার্ড পুল + নরম আভা)
    pool = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(pool).ellipse([cx - 330, cy - 60, cx + 330, cy + 170], fill=(120, 116, 108))
    im = Image.blend(im, pool.filter(ImageFilter.GaussianBlur(56)), 0.55)
    d = ImageDraw.Draw(im)
    # ছোট টুকরা
    for (ox, oy, s2) in ((210, 60, 16), (-190, 90, 12), (150, -80, 9)):
        sp(d, [(cx + ox, cy + oy), (cx + ox + s2 * 2, cy + oy + s2), (cx + ox + s2, cy + oy + s2 * 2)],
           (96, 100, 110), ow=4, sh=(5, 5))
    return vignette(im, 0.75)


# ------------------------------------------------------------------ 2. STREET
def bg_street():
    im = canvas((150, 176, 196))
    d = ImageDraw.Draw(im)
    # আকাশ
    d.rectangle([0, 0, W, 900], fill=(178, 198, 214))
    d.ellipse([-160, 120, 420, 520], fill=(206, 218, 228))
    d.ellipse([620, 60, 1240, 460], fill=(200, 213, 225))
    # দূরের স্কাইলাইন
    random.seed(4)
    x = -40
    while x < W + 60:
        bw = random.randint(90, 170)
        bh = random.randint(220, 520)
        col = random.choice([(120, 140, 162), (108, 128, 150), (132, 152, 172)])
        d.rectangle([x, 900 - bh, x + bw, 900], fill=col, outline=(34, 40, 50), width=5)
        for wy in range(900 - bh + 30, 880, 58):
            for wx in range(x + 16, x + bw - 16, 44):
                d.rectangle([wx, wy, wx + 22, wy + 26], fill=(214, 222, 230))
        x += bw + 12
    # সামনের বাড়ি দুটো
    sr(d, [-60, 420, 300, 1300], (188, 176, 168), ow=8)
    sr(d, [780, 520, 1160, 1300], (176, 166, 160), ow=8)
    for wy in range(500, 1250, 120):
        for wx in range(10, 250, 96):
            sr(d, [wx, wy, wx + 62, wy + 78], (206, 200, 192), ow=5, sh=(6, 7))
    # ফুটপাত + রাস্তা
    d.polygon([(0, 1300), (W, 1300), (W, H), (0, H)], fill=(146, 146, 150), outline=INK, width=8)
    d.rectangle([0, 1300, W, 1360], fill=(168, 166, 168), outline=INK, width=7)
    for i in range(6):
        d.line([(i * 200 - 40, 1470), (i * 200 + 60, 1470)], fill=(214, 210, 200), width=12)
    # ল্যাম্প পোস্ট
    sr(d, [900, 780, 928, 1360], (58, 60, 68), ow=6, sh=(8, 9))
    se(d, [878, 750, 950, 800], (232, 214, 160), ow=6, sh=(8, 8))
    d.rectangle([0, 1352, W, 1362], fill=(150, 148, 150))
    return vignette(im, 0.35)


# ------------------------------------------------------------------ 3. ROOM
def bg_room():
    im = canvas((196, 186, 172))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 1380], fill=(202, 190, 176))
    d.rectangle([0, 1380, W, H], fill=(150, 126, 104), outline=INK, width=8)
    for i in range(9):                       # তক্তা
        d.line([(0, 1400 + i * 62), (W, 1400 + i * 62)], fill=(126, 104, 86), width=4)
    # জানালা + ব্লাইন্ড
    sr(d, [96, 240, 470, 760], (166, 204, 220), ow=8)
    for i in range(9):
        y = 258 + i * 56
        d.rectangle([110, y, 456, y + 26], fill=(240, 238, 230))
        d.line([(110, y + 26), (456, y + 26)], fill=INK, width=4)
    d.rectangle([96, 240, 470, 760], outline=INK, width=8)
    # আয়না
    sr(d, [640, 300, 940, 700], (128, 146, 152), ow=9)
    d.rectangle([668, 328, 912, 672], fill=(176, 196, 200), outline=INK, width=7)
    for i in range(4):                       # কাঁচের ঝিলিক
        d.line([(700 + i * 54, 664), (796 + i * 30, 340)], fill=(226, 238, 240), width=10)
    # শিশুর আঁকা লোহার মানুষ (কাগজে, ক্রেয়নে)
    d.rectangle([120, 900, 400, 1210], fill=(246, 242, 230), outline=INK, width=6)
    d.line([(120, 940), (400, 940)], fill=(210, 60, 50), width=5)   # টেপ
    # ক্রেয়ন ফিগার
    fig_c = (72, 86, 128)
    d.rectangle([244, 1010, 292, 1112], fill=None, outline=fig_c, width=9)
    se_c = (72, 86, 128)
    d.ellipse([250, 962, 292, 1006], outline=se_c, width=8)
    d.line([(238, 1024), (212, 1082)], fill=se_c, width=9)
    d.line([(300, 1024), (326, 1082)], fill=se_c, width=9)
    d.line([(256, 1112), (244, 1176)], fill=se_c, width=9)
    d.line([(282, 1112), (294, 1176)], fill=se_c, width=9)
    d.ellipse([262, 1030, 276, 1044], fill=(226, 196, 90))          # বুকে গোল আলো
    d.ellipse([256, 974, 268, 986], fill=(226, 196, 90))
    d.ellipse([276, 974, 288, 986], fill=(226, 196, 90))
    # জানালার ছায়া
    shadow = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(shadow).polygon([(96, 760), (470, 760), (760, 1380), (260, 1380)], fill=(150, 138, 126))
    im = Image.blend(im, shadow.filter(ImageFilter.GaussianBlur(26)), 0.35)
    d = ImageDraw.Draw(im)
    # বিছানা + তাক
    sr(d, [690, 1210, 1080, 1400], (150, 122, 96), ow=8)          # কাঠের ফ্রেম
    sp(d, [(690, 1210), (1080, 1210), (1080, 1268), (690, 1268)], (226, 218, 204), ow=7, sh=(0, 8))
    sp(d, [(690, 1250), (1080, 1250), (1080, 1330), (690, 1330)], (176, 196, 214), ow=7, sh=(0, 9))
    se(d, [720, 1170, 880, 1240], (242, 236, 226), ow=7, sh=(8, 8))  # বালিশ
    sr(d, [40, 1180, 240, 1400], (150, 118, 88), ow=8)
    sr(d, [40, 1300, 240, 1340], (130, 100, 74), ow=6, sh=(6, 7))
    return vignette(im, 0.3)


# ------------------------------------------------------------------ 4. GHAT
def bg_ghat():
    im = canvas((244, 206, 160))
    d = ImageDraw.Draw(im)
    # সন্ধ্যার আকাশ (ফ্ল্যাট ব্যান্ড)
    for i, c in enumerate([(238, 178, 132), (240, 190, 146), (244, 202, 158),
                           (248, 214, 176), (250, 224, 194)]):
        d.rectangle([0, i * 120, W, (i + 1) * 120], fill=c)
    # সূর্য
    se(d, [700, 300, 940, 540], (250, 216, 150), ow=7, sh=(12, 12))
    # দূরের পাহাড়
    sp(d, [(-40, 620), (120, 470), (300, 600), (460, 430), (660, 610), (860, 470), (1080, 600),
           (1120, 620), (-40, 620)], (150, 158, 140), ow=8, sh=(0, 22))
    sp(d, [(-40, 660), (200, 590), (420, 670), (700, 580), (980, 650), (1120, 620), (1120, 700),
           (-40, 700)], (120, 132, 118), ow=7, sh=(0, 16))
    # নদী
    d.rectangle([0, 640, W, 1400], fill=(96, 148, 148), outline=INK, width=8)
    random.seed(9)
    for i in range(26):
        y = 680 + i * 27
        x0 = random.randint(-100, 700)
        w = random.randint(180, 460)
        d.line([(x0, y), (x0 + w, y)], fill=(132, 174, 170), width=random.choice([6, 8, 10]))
    d.line([(0, 940), (W, 940)], fill=(176, 202, 194), width=5)
    # ঘাটের সিঁড়ি (ডান-নিচ)
    for i in range(6):
        y = 1180 + i * 62
        sp(d, [(600 - i * 26, y), (W, y), (W, y + 62), (600 - i * 26, y + 62)],
           (196, 188, 172) if i % 2 == 0 else (182, 174, 158), ow=6, sh=(0, 8))
    # ডিঙি নৌকা
    sp(d, [(-20, 1500), (60, 1470), (430, 1470), (520, 1510), (420, 1560), (40, 1560)],
       (150, 108, 74), ow=8, sh=(0, 18))
    sp(d, [(-10, 1500), (516, 1512), (424, 1548), (24, 1544)], (188, 146, 104), ow=5, sh=(0, 8))
    d.line([(120, 1560), (300, 1500)], fill=(70, 52, 38), width=7)
    d.line([(240, 1560), (380, 1506)], fill=(70, 52, 38), width=7)
    # বাঁধা খুঁটি + নারকেল গাছ
    sr(d, [640, 900, 676, 1520], (116, 86, 62), ow=7, sh=(10, 10))
    sp(d, [(92, 1420), (110, 700), (132, 700), (152, 1420)], (108, 80, 58), ow=7, sh=(10, 10))
    for i in range(5):
        ang = math.radians(-158 + i * 32)
        tip = (121 + math.cos(ang) * 210, 706 + math.sin(ang) * 120 + 70)
        mid = ((121 + tip[0]) / 2 + 10, (706 + tip[1]) / 2 - 54)
        sp(d, [(119, 700), (mid[0] - 16, mid[1] - 12), (tip[0], tip[1]),
               (mid[0] + 6, mid[1] + 18)], (72, 116, 76), ow=5, sh=(5, 7))
    # নৌকার ছই (বাঁশের চালা)
    sp(d, [(150, 1500), (196, 1418), (330, 1418), (372, 1500)], (176, 148, 96), ow=7, sh=(0, 10))
    for i in range(4):
        d.line([(196 + i * 44, 1420), (176 + i * 46, 1498)], fill=(128, 104, 64), width=6)
    return vignette(im, 0.32)


# ------------------------------------------------------------------ 5. LAB
def bg_lab():
    im = canvas((22, 30, 38))
    d = ImageDraw.Draw(im)
    # খিলান
    for i, r in enumerate((760, 700, 640)):
        d.arc([540 - r, 380 - r, 540 + r, 380 + r], 180, 360,
              fill=(44 + i * 12, 60 + i * 14, 72 + i * 14), width=16)
    d.rectangle([0, 380, W, 1400], fill=(28, 38, 48))
    # মেঝে
    d.rectangle([0, 1400, W, H], fill=(32, 42, 52), outline=INK, width=8)
    for i in range(5):
        d.line([(0, 1460 + i * 92), (W, 1460 + i * 92)], fill=(42, 54, 66), width=4)
    # বড় স্ক্রিন
    sr(d, [120, 300, 960, 900], (18, 26, 34), ow=10)
    d.rectangle([150, 330, 930, 870], fill=(12, 40, 48), outline=(96, 200, 210), width=7)
    # গ্রিড + লাইন-চার্ট
    for i in range(8):
        d.line([(150, 360 + i * 66), (930, 360 + i * 66)], fill=(22, 66, 74), width=3)
    pts = [(160 + i * 96, 780 - (i * 37) % 300) for i in range(9)]
    line(d, pts, (120, 232, 240), 9)
    B.draw(im, (540, 392), "MEMORY LOST", 88, (255, 96, 96), weight=800, anchor="ma")
    B.draw(im, (540, 470), "স্মৃতি লিক ৯৮.৪%", 40, (128, 226, 236), weight=700, anchor="ma")
    # সাইড কনসোল
    sr(d, [40, 1020, 300, 1400], (38, 50, 62), ow=8)
    sr(d, [800, 1020, 1040, 1400], (38, 50, 62), ow=8)
    for i in range(5):
        d.rectangle([70, 1050 + i * 62, 270, 1090 + i * 62], fill=(20, 30, 40), outline=(70, 210, 220), width=4)
        d.rectangle([830, 1050 + i * 62, 1010, 1090 + i * 62], fill=(20, 30, 40), outline=(70, 210, 220), width=4)
    # ভাইব্রেনিয়াম-গ্লো ফালি
    for x in (360, 540, 720):
        d.rectangle([x - 7, 900, x + 7, 1400], fill=(146, 104, 232))
    g = Image.new("RGB", (W, H), (0, 0, 0))
    gd = ImageDraw.Draw(g)
    gd.rectangle([340, 880, 380, 1400], fill=(90, 60, 170))
    gd.rectangle([520, 880, 560, 1400], fill=(90, 60, 170))
    im = Image.blend(im, Image.blend(im, g, 0.0), 1.0)
    return vignette(im, 0.5)


# ------------------------------------------------------------------ 6. PAGE
def bg_page():
    im = canvas((238, 230, 208))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, H], fill=(236, 228, 206))
    # রুল টানা লাইন
    for i in range(26):
        d.line([(70, 300 + i * 56), (1010, 300 + i * 56)], fill=(196, 196, 182), width=4)
    # খাতার স্পাইরাল ছিদ্র (বাঁ দিকে)
    for i in range(9):
        se(d, [30, 260 + i * 78, 62, 292 + i * 78], (150, 146, 134), ow=4, sh=(4, 4))
    # হাতের লেখা (আবстракт কালি-দাগ)
    random.seed(21)
    rows = [0, 1, 2, 4, 5, 7, 8, 9, 11, 12, 13, 15, 16, 18, 19, 21]
    for r in rows:
        y = 322 + r * 56
        x = 110
        while x < 900:
            w = random.randint(46, 130)
            d.line([(x, y), (x + w, y - random.randint(-5, 5))], fill=(46, 44, 52), width=6)
            if random.random() < 0.3:                    # উপরে-নিচে ঝুল
                d.line([(x + w * 0.4, y), (x + w * 0.42, y - 26)], fill=(46, 44, 52), width=6)
            x += w + random.randint(18, 44)
    # শেষ লাইন: বড় কালি, লাল আন্ডারলাইন
    d.line([(110, 1560), (860, 1560)], fill=(46, 44, 52), width=9)
    d.line([(140, 1612), (700, 1612)], fill=(46, 44, 52), width=9)
    d.line([(96, 1600), (900, 1596)], fill=(196, 62, 52), width=10)
    # কালির ছোপ
    for (x, y, r) in ((880, 1480, 22), (1000, 300, 14), (60, 1400, 18)):
        d.ellipse([x - r, y - r, x + r, y + r], fill=(58, 54, 62))
    return im


# ------------------------------------------------------------------ 7. DOORS
def bg_doors():
    im = canvas((16, 12, 22))
    d = ImageDraw.Draw(im)
    # দরজার ফ্রেম
    d.polygon([(280, 1520), (280, 520), (540, 300), (800, 520), (800, 1520)],
              fill=(40, 32, 50), outline=INK, width=10)
    d.polygon([(330, 1480), (330, 560), (540, 380), (750, 560), (750, 1480)],
              fill=(255, 253, 240), outline=INK, width=9)
    # ফাটল
    line(d, [(540, 380), (516, 620), (560, 760), (524, 980), (556, 1180), (534, 1480)],
         (40, 32, 50), 8)
    line(d, [(330, 900), (470, 940), (540, 900), (640, 960), (750, 920)], (40, 32, 50), 7)
    # আলোর রশ্মি
    beam = Image.new("RGB", (W, H), (0, 0, 0))
    bd = ImageDraw.Draw(beam)
    bd.polygon([(340, 1480), (740, 1480), (900, H), (180, H)], fill=(120, 104, 92))
    light = Image.new("RGB", (W, H), (0, 0, 0))
    ld = ImageDraw.Draw(light)
    ld.polygon([(300, 430), (780, 430), (960, 1130), (120, 1130)], fill=(48, 44, 40))
    im = Image.blend(im, light.filter(ImageFilter.GaussianBlur(90)), 0.9)
    rim = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(rim).polygon([(280, 1520), (280, 520), (540, 300), (800, 520), (800, 1520)],
                                fill=(210, 206, 190))
    im = Image.blend(im, rim.filter(ImageFilter.GaussianBlur(48)), 0.42)
    d = ImageDraw.Draw(im)
    d.polygon([(280, 1520), (280, 520), (540, 300), (800, 520), (800, 1520), (770, 1520),
               (770, 540), (540, 330), (310, 540), (310, 1520)], fill=(30, 24, 38), outline=INK, width=8)
    # ভাসমান টুকরা
    random.seed(33)
    for i in range(16):
        cx, cy = random.randint(60, 1020), random.randint(240, 1500)
        if 300 < cx < 780 and 360 < cy < 1500:
            continue
        s2 = random.randint(10, 26)
        d.polygon([(cx, cy), (cx + s2, cy + s2 * 0.6), (cx + s2 * 0.4, cy + s2 * 1.5)],
                  fill=(72, 58, 84), outline=INK, width=4)
    return vignette(im, 0.6)


# ------------------------------------------------------------------ end card
def end_card(cta_lines):
    im = canvas((12, 10, 15))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, H], fill=(12, 10, 15))
    for i in range(18):
        d.line([(0, 1490 + i * 24), (W, 1490 + i * 24)], fill=(20 + i, 17 + i, 24 + i), width=10)
    d.line([(0, 1490), (W, 1490)], fill=(96, 84, 108), width=6)
    B.draw(im, (540, 300), "AVENGERS-এর নাম", 86, (236, 232, 220), weight=800, anchor="ma")
    B.draw(im, (540, 400), "ভুলে গেলে?", 96, (255, 214, 92), weight=800, anchor="ma")
    B.draw(im, (540, 560), "WHAT IF...", 56, (200, 120, 240), weight=700, anchor="ma")
    y = 800
    for ln in cta_lines:
        B.draw(im, (540, y), ln, 62, (240, 238, 232), weight=700, anchor="ma")
        y += 96
    B.draw(im, (540, 1240), "কমেন্টে লেখো", 78, (255, 214, 92), weight=800, anchor="ma")
    return im
