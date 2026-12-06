"""বাংলা লেখা — HarfBuzz শেপিং + fontTools আউটলাইন।

Pillow-এ raqm নেই, তাই বাংলা যুক্তাক্ষর/কার-ফলা ঠিকভাবে বসে না।
এখানে uharfbuzz দিয়ে শেপিং করে গ্লিফ আইডি নেওয়া হয়, fontTools দিয়ে
আউটলাইন বের করে PIL পলিগনে ভরা হয় (২× সুপারস্যাম্পল → অ্যান্টি-অ্যালিয়াস)।
"""
import os
from functools import lru_cache

import numpy as np
import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageChops, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "salam-sir-01", "fonts", "NotoSansBengali.ttf")


def _flat(pts, steps=10):
    """কনট্যুর পয়েন্ট (অন-কার্ভ/অফ-কার্ভ) → পলিলাইন।"""
    if not pts:
        return []
    out = []
    n = len(pts)
    # None দিয়ে শেষ হলে: কনট্যুরে কোনো অন-কার্ভ পয়েন্ট নেই
    if pts[-1] is None:
        pts = list(pts[:-1])
        if not pts:
            return []
        a, b = pts[-1], pts[0]
        pts = [((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0)] + pts
        n = len(pts)
    # প্রথম অন-কার্ভ খুঁজে শুরু
    start = 0
    for i, p in enumerate(pts):
        if p is not None:
            start = i
            break
    seq = pts[start:] + pts[:start]
    cur = seq[0]
    out.append(cur)
    i = 1
    while i < len(seq):
        p = seq[i]
        if p is None:  # কনিক
            ctrl = seq[i - 1]
            end = seq[i + 1]
            for s in range(1, steps + 1):
                t = s / steps
                x = (1 - t) ** 2 * cur[0] + 2 * (1 - t) * t * ctrl[0] + t * t * end[0]
                y = (1 - t) ** 2 * cur[1] + 2 * (1 - t) * t * ctrl[1] + t * t * end[1]
                out.append((x, y))
            cur = end
            i += 2
        else:
            out.append(p)
            cur = p
            i += 1
    return out


class _PolyPen(BasePen):
    """গ্লিফ আউটলাইন → পলিলাইন (BasePen নিজেই implied on-curve মেটায়)।"""

    def __init__(self, glyphSet, steps=10):
        super().__init__(glyphSet)
        self.polys, self.cur, self.steps = [], [], steps

    def _moveTo(self, p):
        self.flush()
        self.cur = [p]

    def _lineTo(self, p):
        self.cur.append(p)

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1] if self.cur else p1
        for s in range(1, self.steps + 1):
            t = s / self.steps
            u = 1 - t
            self.cur.append((u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
                             u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]))

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1] if self.cur else p1
        for s in range(1, self.steps + 1):
            t = s / self.steps
            u = 1 - t
            self.cur.append((
                u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
                u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))

    def _closePath(self):
        self.flush()

    def _endPath(self):
        self.flush()

    def flush(self):
        if len(self.cur) > 2:
            self.polys.append(self.cur)
        self.cur = []


class Bangla:
    def __init__(self, path=FONT):
        self.tt = TTFont(path, fontNumber=0, lazy=True)
        self.upem = self.tt["head"].unitsPerEm
        self.gs = self.tt.getGlyphSet()
        self.order = self.tt.getGlyphOrder()
        blob = hb.Blob.from_file_path(path)
        self.face = hb.Face(blob)
        self.hbfont = hb.Font(self.face)
        self._outline = {}

    # ---- শেপিং
    def run(self, text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        buf.direction = "ltr"
        hb.shape(self.hbfont, buf)
        return [(i.codepoint, p.x_advance, p.x_offset, p.y_offset)
                for i, p in zip(buf.glyph_infos, buf.glyph_positions)]

    def glyph(self, gid):
        if gid in self._outline:
            return self._outline[gid]
        name = self.order[gid]
        pen = _PolyPen(self.gs, 10)
        try:
            self.gs[name].draw(pen)
        except Exception:
            self._outline[gid] = []
            return []
        pen.flush()
        self._outline[gid] = pen.polys
        return pen.polys

    # ---- আঁকা
    def width(self, text, size):
        s = size / self.upem
        return sum(a for _, a, _, _ in self.run(text)) * s

    def image(self, text, size, color=(43, 33, 26, 255), ss=2, pad=8):
        """এক লাইনের শেপড টেক্সট → RGBA (ইনক-বক্সে ক্রপ করা)।

        একই (টেক্সট, সাইজ, রঙ) বারবার লাগে — ফ্রেম-রেন্ডারে এটাই সবচেয়ে ব্যয়বহুল
        অংশ, তাই ফল ক্যাশে রেখে কপি ফেরত দেওয়া হয় (কলার নিজের কপি বদলাতে পারে)।"""
        key = (id(self), text, size, tuple(color), ss, pad)
        hit = _IMG_CACHE.get(key)
        if hit is None:
            hit = self._render_image(text, size, color, ss, pad)
            if len(_IMG_CACHE) > 512:
                _IMG_CACHE.clear()
            _IMG_CACHE[key] = hit
        return hit.copy()

    def _render_image(self, text, size, color=(43, 33, 26, 255), ss=2, pad=8):
        s = size * ss / self.upem
        Wss = int(max(1, self.width(text, size)) * ss) + 2 * pad
        Hss = int(size * 1.85 * ss) + 2 * pad
        acc = Image.new("L", (max(4, Wss), max(4, Hss)), 0)
        oy = size * 1.30 * ss
        x = 0.0
        for gid, adv, xo, yo in self.run(text):
            gx, gy = x + xo, yo
            polys = [[((gx + px) * s + pad, oy - (py - gy) * s) for px, py in poly]
                     for poly in self.glyph(gid)]
            if polys:
                xs = [p[0] for poly in polys for p in poly]
                ys = [p[1] for poly in polys for p in poly]
                x0, y0 = int(min(xs)) - 2, int(min(ys)) - 2
                bw = int(max(xs)) - x0 + 3
                bh = int(max(ys)) - y0 + 3
                if bw > 0 and bh > 0:
                    gm = Image.new("1", (bw, bh), 0)
                    for poly in polys:
                        t = Image.new("1", (bw, bh), 0)
                        ImageDraw.Draw(t).polygon([(px - x0, py - y0) for px, py in poly], fill=1)
                        gm = ImageChops.logical_xor(gm, t)
                    acc.paste(255, (x0, y0), gm)
            x += adv
        acc = acc.resize((max(2, acc.width // ss), max(2, acc.height // ss)), Image.LANCZOS)
        bb = acc.getbbox()
        if bb:
            acc = acc.crop(bb)
        out = Image.new("RGBA", acc.size, color[:3] + (255,))
        out.putalpha(acc)
        return out

    def draw(self, dst, xy, text, size, color=(43, 33, 26, 255), anchor="mm", lw=0):
        """anchor: প্রথম অক্ষর l/m/r (বাঁ/মাঝ/ডান), দ্বিতীয় t/m/b (উপর/মাঝ/নিচ)।"""
        im = self.image(text, size, color)
        x, y = xy
        if anchor[0] == "m":
            x -= im.width // 2
        elif anchor[0] == "r":
            x -= im.width
        if anchor[1] == "m":
            y -= im.height // 2
        elif anchor[1] == "b":
            y -= im.height
        dst.alpha_composite(im, (int(x), int(y)))
        return im


_IMG_CACHE = {}


@lru_cache(maxsize=1)
def B():
    return Bangla()
