"""অ্যানিম্যাল-কার্ড স্টাইল — রিইউজেবল কিট।

রেফারেন্স: style-kit/ref-animal-cards.png  (ব্যবহারকারীর দেওয়া ছবি)
স্পেক:     style-kit/STYLE.md

    import kit
    kit.sheet([{"name": "Penchha", "tag": "Wise elder owl", "art": my_owl}],
              "out.png")

প্রতিটা কার্ডের আর্ট ফাংশন আঁকে **কার্ড-স্পেসে** (0…248 × 0…496), kit নিজে
স্কেল করে। রেন্ডার হয় ৩ গুণে, শেষে LANCZOS দিয়ে নামানো হয় — তাই কিনারা
মসৃণ, কোনো অ্যান্টি-অ্যালিয়াস ঝামেলা নেই।
"""

import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- প্যালেট
PAGE = (25, 25, 25)          # #191919  পেজের কালো-চারকোল
PASTELS = [                  # পাঁচটা কার্ড-রং, ঘুরিয়ে ব্যবহার
    (243, 227, 195),         # #F3E3C3 ক্রিম
    (215, 235, 208),         # #D7EBD0 মিন্ট
    (230, 224, 243),         # #E6E0F3 ল্যাভেন্ডার
    (216, 238, 242),         # #D8EEF2 আইস-ব্লু
    (246, 217, 227),         # #F6D9E3 পিঙ্ক
]
INK = (43, 32, 24)           # #2B2018  সব আউটলাইন
CREAM = (246, 238, 222)      # পেট/মুখের হালকা অংশ
WHITE = (255, 255, 255)
GREY = (158, 158, 158)       # #9E9E9E  সাবটাইটেল
RED = (214, 74, 62)
GOLD = (240, 180, 62)
GREEN = (46, 125, 91)
ORANGE = (240, 138, 36)
BROWN = (139, 94, 60)
BLACK = (30, 28, 30)

# ---------------------------------------------------------------- জ্যামিতি (কার্ড-স্পেস)
CARD_W, CARD_H = 248, 496
GAP, MARGIN, RADIUS = 24, 32, 18
NAME_SIZE, TAG_SIZE = 28, 24
NAME_GAP, TAG_GAP = 34, 38     # কার্ডের নিচ থেকে নাম / সাবটাইটেলের দূরত্ব
BOTTOM = 46                    # ছবির নিচে ফাঁকা
LW = 4.0                       # মূল আউটলাইন (কার্ড-স্পেসে)


# ---------------------------------------------------------------- আঁকার কলম
class Pen:
    """কার্ড-স্পেস (0…248, 0…496) → পিক্সেল।"""

    def __init__(self, draw, k):
        self.d = draw
        self.k = k

    def p(self, x, y):
        return (x * self.k, y * self.k)

    def w(self, v):
        return max(1.0, v * self.k)

    def ell(self, cx, cy, rx, ry, fill, lw=LW, ink=INK, top=None):
        x0, y0 = self.p(cx - rx, cy - ry)
        x1, y1 = self.p(cx + rx, cy + ry)
        self.d.ellipse([x0, y0, x1, y1], fill=fill,
                       outline=ink if lw else None,
                       width=int(self.w(lw)) if lw else 0)

    def rect(self, x0, y0, x1, y1, fill, lw=LW, ink=INK, r=0):
        p0, p1 = self.p(x0, y0), self.p(x1, y1)
        if r:
            self.d.rounded_rectangle([p0, p1], radius=self.w(r), fill=fill,
                                     outline=ink if lw else None,
                                     width=int(self.w(lw)) if lw else 0)
        else:
            self.d.rectangle([p0, p1], fill=fill,
                             outline=ink if lw else None,
                             width=int(self.w(lw)) if lw else 0)

    def poly(self, pts, fill, lw=LW, ink=INK):
        self.d.polygon([self.p(*q) for q in pts], fill=fill,
                       outline=ink if lw else None,
                       width=int(self.w(lw)) if lw else 0)

    def line(self, pts, col=INK, lw=LW, cap=True):
        pp = [self.p(*q) for q in pts]
        w = int(self.w(lw))
        self.d.line(pp, fill=col, width=w, joint="curve")
        if cap:
            for q in (pp[0], pp[-1]):
                r = w / 2.0
                self.d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=col)

    def arc(self, cx, cy, rx, ry, a0, a1, lw=LW, col=INK):
        x0, y0 = self.p(cx - rx, cy - ry)
        x1, y1 = self.p(cx + rx, cy + ry)
        self.d.arc([x0, y0, x1, y1], a0, a1, fill=col, width=int(self.w(lw)))

    # ------------------------------------------------------------ চোখ (স্টাইলের প্রাণ)
    def thick(self, pts, col, w, ink=INK, ink_w=9):
        """মোটা বাঁকা রেখা (লেজ/দাড়ি) — আগে কালিতে বড় করে, তারপর রঙে।"""
        if ink:
            self.line(pts, col=ink, lw=w + ink_w)
        self.line(pts, col=col, lw=w)

    def eye(self, cx, cy, r=22, iris=0.52, look=(0.0, 0.0), lid=0.0):
        self.ell(cx, cy, r, r * (1.0 - 0.55 * lid), WHITE, LW * 0.85)
        if lid > 0.72:
            return
        dx, dy = look[0] * r * 0.30, look[1] * r * 0.24
        self.ell(cx + dx, cy + dy, r * iris, r * iris * (1.0 - 0.35 * lid), BLACK, 0)
        self.ell(cx + dx - r * 0.26, cy + dy - r * 0.30, r * 0.17, r * 0.17, WHITE, 0)

    def brow(self, cx, cy, w=30, tilt=0.0, lw=6.0):
        """tilt>0 → ভেতরের দিক নিচে (রাগী); tilt<0 → ভেতরের দিক উপরে (ভাবুক)।"""
        self.line([(cx - w / 2, cy - tilt * 6), (cx + w / 2, cy + tilt * 6)], lw=lw)

    def collar(self, cx, cy, w=120, h=26, col=RED, stripe=WHITE, n=5):
        self.rect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, col, lw=LW, r=h / 2)
        for i in range(n):
            x = cx - w / 2 + w * (i + 0.5) / n
            self.line([(x, cy - h * 0.36), (x, cy + h * 0.36)], col=stripe, lw=h * 0.14, cap=False)


def qbez(a, c, b, n=24):
    """কোয়াড্রাটিক বেজিয়ে → পয়েন্টের লিস্ট (মসৃণ লেজ/পাখনা আঁকতে)।"""
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
                    u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]))
    return out


# ---------------------------------------------------------------- শিট
def _font(size, bold=True):
    from PIL import ImageFont
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    for base in ("/usr/share/fonts/truetype/dejavu",):
        p = os.path.join(base, name)
        if os.path.exists(p):
            return ImageFont.truetype(p, int(size))
    return ImageFont.load_default()


def _is_bn(text):
    return any("\u0980" <= ch <= "\u09ff" for ch in text or "")


def _text(im, xy, text, px, colour, bold=True):
    """ল্যাটিন → DejaVu; বাংলা → btext (HarfBuzz শেপিং), একই সেন্টারে।"""
    if _is_bn(text):
        import sys
        here = os.path.dirname(os.path.abspath(__file__))
        sys.path.insert(0, os.path.join(here, "..", "..", "flat"))
        from btext import B
        B().draw(im, xy, text, px, color=tuple(colour) + (255,), anchor="mm")
    else:
        ImageDraw.Draw(im).text(xy, text, font=_font(px, bold), fill=colour, anchor="mm")


def sheet(items, path, k=1.0, ss=3, bg=PAGE):
    """items: [{name, tag, art(Pen), pastel(int|tuple)}] → PNG পাথ

    k=1.0 → রেফারেন্সের মাপে ঠিক (১৪০০×৬৬২); k=2 → ২× বড়ি।
    """
    n = len(items)
    w = MARGIN * 2 + CARD_W * n + GAP * (n - 1)
    h = MARGIN + CARD_H + TAG_GAP + TAG_SIZE * 0.55 + BOTTOM
    S = k * ss
    im = Image.new("RGBA", (int(w * S), int(h * S)), tuple(bg) + (255,))
    d = ImageDraw.Draw(im)
    pen = Pen(d, S)

    for i, it in enumerate(items):
        x0 = MARGIN + i * (CARD_W + GAP)
        col = it.get("pastel", i)
        col = PASTELS[col] if isinstance(col, int) else col
        d.rounded_rectangle([pen.p(x0, MARGIN), pen.p(x0 + CARD_W, MARGIN + CARD_H)],
                            radius=pen.w(RADIUS), fill=col)
        # আর্ট
        art = Image.new("RGB", (int(CARD_W * S), int(CARD_H * S)), col)
        ad = ImageDraw.Draw(art)
        it["art"](Pen(ad, S))
        im.paste(art, (int(x0 * S), int(MARGIN * S)))
        # ক্যাপশন
        cx = (x0 + CARD_W / 2) * S
        bn = _is_bn(it["name"])
        nsz = NAME_SIZE * (1.06 if bn else 1.0)
        ny = (MARGIN + CARD_H + NAME_GAP + (4 if bn else 0)) * S
        ty = (MARGIN + CARD_H + TAG_GAP + NAME_SIZE * (1.00 if bn else 0.62)) * S
        _text(im, (cx, ny), it["name"], nsz * S, WHITE)
        if it.get("tag"):
            _text(im, (cx, ty), it["tag"], TAG_SIZE * S, GREY, bold=False)

    out = im.resize((int(w * k), int(h * k)), Image.LANCZOS).convert("RGB")
    out.save(path)
    return path
