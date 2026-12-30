"""কাগজের মুখ — চোখের পাতা, চোখ সরানো, ভুরু, আর পাঁচটা ঠোঁটের কাগজ।

রিগের মাথাটা ছিল এক টুকরো স্থির কাগজ। এখানে মাথাটা আরও কয়েক টুকরোয় ভাঙা হয়:
স্কিনের প্যাচ (মূল চোখ-ভুরু-ঠোঁট মুছে ফেলে), চোখের সাদা কাগজ, মণি, উপরের পাতা,
ল্যাশের দাগ, ভুরু, আর মুখ। সবই কাগজের মতো সমতল, কাটা কিনারা।

ভিসিম (rupmohel-01/visemes.py থেকে): 0 = বন্ধ, 1 = চাপা, 2 = আ, 3 = ই, 4 = ও।

    python3 face.py            # build/faceqa.png — কয়েকটা অবস্থার শিট
"""

import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CEL = os.path.join(os.path.dirname(HERE), "cel")
sys.path.insert(0, CEL)
import rig as RIG  # noqa: E402

BUILD = os.path.join(HERE, "build")

# আঁকা থেকে মাপা: চোখ, ভুরু, ঠোঁট (মাথার স্থানীয় কোঅর্ডিনেট)
ARIF = dict(eye_l=(10, 62, 27, 71), eye_r=(46, 62, 63, 71),
            brow=(51, 58), mouth=(25, 99, 49, 105))
S = 4  # সুপারস্যাম্পল — ৭৪ পিক্সেল চওড়া মাথাতেও কিনারা পরিষ্কার থাকে

LASH = (34, 26, 24)
SCLERA = (250, 245, 233)
IRIS = (72, 52, 44)
PUPIL = (18, 16, 16)
BROW = (30, 25, 23)
MOUTH = (54, 27, 29)
TONGUE = (150, 66, 60)
TEETH = (238, 231, 217)
LIP = (46, 30, 28)


def _med(px):
    return tuple(int(v) for v in np.median(px, axis=0))


class Face:
    def __init__(self, name, over=None):
        self.r = RIG.rig(name)
        self.name = name
        # ৭৪ পিক্সেল চওড়া আঁকা ক্লোজ-আপে বড় করা হয় — দানাগুলো মসৃণ করে নেওয়া
        self.head = (self.r.parts["head"]["img"].filter(ImageFilter.MedianFilter(3))
                     .filter(ImageFilter.GaussianBlur(0.8)))
        self.W, self.H = self.head.size
        self.over = over or {}
        self.eye_l, self.eye_r, self.brow, self.mouth = self._detect()
        for k in ("eye_l", "eye_r", "brow", "mouth"):
            if k in self.over:
                setattr(self, k, self.over[k])
        self.eye_l, self.eye_r = tuple(int(v) for v in self.eye_l), tuple(int(v) for v in self.eye_r)
        self.brow, self.mouth = tuple(int(v) for v in self.brow), tuple(int(v) for v in self.mouth)
        self._cache = {}

    # ------------------------------------------------------------ landmarks
    def _detect(self):
        a = np.asarray(self.head).astype(int)
        al = a[..., 3] > 200
        rgb, lum = a[..., :3], a[..., :3].mean(2)
        H, W = self.H, self.W
        mx, mn = rgb.max(2), rgb.min(2)

        # চোখের সাদা: উজ্জ্বল, কম স্যাচুরেটেড, মুখের উপরের অংশে
        white = (mn > 145) & ((mx - mn) < 70) & al
        white[: int(H * 0.26)] = False
        white[int(H * 0.56):] = False
        ys, xs = np.where(white)
        if len(xs) >= 12:
            # দুটো চোখ আলাদা করা: x-অক্ষে সবচেয়ে বড় ফাঁকটাই নাকের সেতু
            ux = np.unique(xs)
            gaps = np.diff(ux)
            cut = ux[int(np.argmax(gaps))] + 0.5 if len(gaps) else np.median(ux)
            left = xs <= cut
            el = (int(xs[left].min()), int(ys[left].min()), int(xs[left].max()), int(ys[left].max()))
            er = (int(xs[~left].min()), int(ys[~left].min()), int(xs[~left].max()), int(ys[~left].max()))
        else:
            el = (int(W * 0.13), int(H * 0.40), int(W * 0.38), int(H * 0.46))
            er = (int(W * 0.62), int(H * 0.40), int(W * 0.87), int(H * 0.46))

        # ভুরু: চোখের ঠিক উপরে অন্ধকার ডোরা
        ytop = max(0, el[1] - int(H * 0.14))
        band = (lum < 85) & al
        y0, y1 = None, None
        for y in range(ytop, el[1]):
            seg = band[y, int(W * 0.06): int(W * 0.94)]
            if seg.sum() >= max(4, int(W * 0.10)):
                y0 = y if y0 is None else y0
                y1 = y
        if y0 is None:
            y0, y1 = int(H * 0.30), int(H * 0.36)
        brow = (y0, y1)

        # মুখ: নাকের নিচে মাঝখানে অন্ধকার的水平 রেখা
        my0 = int(H * 0.55)
        my1 = int(H * 0.80)
        best = None
        for y in range(my0, my1):
            seg = band[y, int(W * 0.30): int(W * 0.70)]
            c = int(seg.sum())
            if c >= max(3, int(W * 0.06)):
                xsr = np.where(seg)[0]
                w = xsr.max() - xsr.min()
                if 6 <= w <= int(W * 0.62):
                    if best is None:
                        best = [y, y, xsr.min(), xsr.max()]
                    else:
                        best[1] = y
                        best[2] = min(best[2], xsr.min())
                        best[3] = max(best[3], xsr.max())
        if best:
            mouth = (best[2] + int(W * 0.30), best[0], best[3] + int(W * 0.30), best[1])
        else:
            mouth = (int(W * 0.32), int(H * 0.64), int(W * 0.68), int(H * 0.67))
        return el, er, brow, mouth

    # ------------------------------------------------------------ skin fill
    def _skin_row(self, a, al, y, ranges):
        for x0, x1 in ranges:
            seg = a[y, x0:x1]
            m = al[y, x0:x1]
            if not m.any():
                continue
            cand = seg[m]
            lum = cand[:, :3].mean(1)
            ok = (lum > 60) & (lum < 225)
            if ok.sum() >= 2:
                return _med(cand[ok][:, :3])
        return None

    def _patch(self, big, box, ranges):
        """বাক্সের ভেতরের মূল আঁকা মুছে ফেলা — প্রতি সারিতে পাশের চামড়ার রঙ ধরে।"""
        a = np.asarray(big)
        al = a[..., 3] > 200
        x0, y0, x1, y1 = [int(v * S) for v in box]
        x0, y0 = max(0, x0), max(0, y0)
        x1, y1 = min(a.shape[1], x1), min(a.shape[0], y1)
        out = a.copy()
        last = None
        for y in range(y0, y1):
            c = self._skin_row(a, al, y, [(int(r0 * S), int(r1 * S)) for r0, r1 in ranges])
            if c is None:
                c = last
            if c is None:
                continue
            last = c
            out[y, x0:x1, :3] = np.array(c, np.uint8)
        img = Image.fromarray(out, "RGBA")
        m = Image.new("L", img.size, 0)
        ImageDraw.Draw(m).rectangle([x0, y0, x1 - 1, y1 - 1], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(3.4 * S))
        return Image.composite(img, big, m)

    # ------------------------------------------------------------ drawing
    def render(self, v=0, amt=0.0, blink=0.0, gaze=(0.0, 0.0), brow=0.0, smile=0.0):
        key = (int(v), round(float(amt), 1), round(float(blink), 1),
               round(float(gaze[0]), 1), round(float(gaze[1]), 1),
               round(float(brow), 1), round(float(smile), 1))
        if key in self._cache:
            return self._cache[key]

        W, H = self.W, self.H
        big = self.head.resize((W * S, H * S), Image.LANCZOS)
        ex0 = min(self.eye_l[0], self.eye_r[0]) - 3
        ex1 = max(self.eye_l[2], self.eye_r[2]) + 3
        ey0 = min(self.eye_l[1], self.eye_r[1]) - 6
        ey1 = max(self.eye_l[3], self.eye_r[3]) + 6
        # ভুরুয়ের হাত দেওয়া হয় না — মূল আঁকা ভুরুটাই থাকে, তাই মুখটা চেনা লাগে
        big = self._patch(big, (ex0, ey0, ex1, ey1),
                          [(max(1, ex0 - 5), ex0 - 1),
                           (self.eye_l[2] + 2, self.eye_r[0] - 2),
                           (ex1 + 1, min(W - 2, ex1 + 5))])
        m = self.mouth
        big = self._patch(big, (m[0] - 3, m[1] - 4, m[2] + 3, m[3] + 2),
                          [(max(1, m[0] - 12), m[0] - 5), (m[2] + 5, min(W - 2, m[2] + 12))])

        d = ImageDraw.Draw(big)

        def E(cx, cy, rx, ry, fill):
            d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], fill=fill)

        def L(p0, p1, w, fill):
            d.line([p0[0] * S, p0[1] * S, p1[0] * S, p1[1] * S], fill=fill, width=max(1, int(w * S)))

        gx, gy = gaze
        for (bx0, by0, bx1, by1) in (self.eye_l, self.eye_r):
            cx = (bx0 + bx1) / 2.0
            cy = (by0 + by1) / 2.0 + 0.4
            rx = max(5.0, (bx1 - bx0) / 2.0 + 0.6)
            ry = max(3.0, (by1 - by0) * 0.36)
            # সাদা কাগজ
            E(cx, cy, rx, ry, SCLERA + (255,))
            # মণি — সাদার ভেতরে ক্লিপ করা
            layer = Image.new("RGBA", big.size, (0, 0, 0, 0))
            dl = ImageDraw.Draw(layer)
            ix, iy = cx + gx, cy + gy
            r = min(2.7, ry * 0.90)
            dl.ellipse([(ix - r) * S, (iy - r) * S, (ix + r) * S, (iy + r) * S], fill=IRIS + (255,))
            dl.ellipse([(ix - r * 0.52) * S, (iy - r * 0.52) * S,
                        (ix + r * 0.52) * S, (iy + r * 0.52) * S], fill=PUPIL + (255,))
            dl.ellipse([(ix + r * 0.18) * S, (iy - r * 0.55) * S,
                        (ix + r * 0.62) * S, (iy - r * 0.10) * S], fill=SCLERA + (235,))
            clip = Image.new("L", big.size, 0)
            ImageDraw.Draw(clip).ellipse([(cx - rx) * S, (cy - ry) * S,
                                          (cx + rx) * S, (cy + ry) * S], fill=255)
            big.paste(layer, (0, 0), Image.composite(layer.split()[3], Image.new("L", big.size, 0), clip))
            # উপরের পাতা — নেমে এলে চোখ বন্ধ
            rest = cy - ry + 2.0 * ry * (0.06 - 0.05 * float(np.clip(brow, -1, 1)))
            lid_y = rest + (cy + ry + 0.8 - rest) * float(np.clip(blink, 0, 1))
            skin = self._skin_row(np.asarray(big), np.asarray(big)[..., 3] > 200,
                                  int(np.clip(lid_y * S, 1, H * S - 2)), [(1, 4)])
            skin = skin or (168, 116, 86)
            d.rectangle([(cx - rx - 1) * S, (cy - ry - 3) * S, (cx + rx + 1) * S, lid_y * S],
                        fill=tuple(int(c) for c in skin) + (255,))
            bow = 0.55 * (1.0 - blink)
            d.line([(cx - rx) * S, (lid_y - bow * 0.2) * S, cx * S, (lid_y + bow) * S,
                    (cx + rx) * S, (lid_y - bow * 0.2) * S], fill=LASH + (255,),
                   width=max(1, int(1.35 * S)), joint="curve")

        self._mouth(big, v, amt, smile)
        out = big.resize((W, H), Image.LANCZOS)
        if len(self._cache) > 300:
            self._cache.pop(next(iter(self._cache)))
        self._cache[key] = out
        return out

    def _mouth(self, big, v, amt, smile):
        m = self.mouth
        cx = (m[0] + m[2]) / 2.0
        cy = (m[1] + m[3]) / 2.0 + 0.4
        hw = max(6.0, (m[2] - m[0]) / 2.0)
        d = ImageDraw.Draw(big)
        up = smile * 1.6

        if v in (0, 1):                      # বন্ধ / চাপা
            t = 1.25 if v == 0 else 1.7
            d.line([(cx - hw * 0.95) * S, (cy - 0.5 - up) * S, cx * S, (cy + 1.2) * S,
                    (cx + hw * 0.95) * S, (cy - 0.5 - up) * S], fill=LIP + (255,),
                   width=max(1, int(t * S)), joint="curve")
            # নিচের ঠোঁটের আভাস — খুব হালকা, নইলে দাগের মতো দেখায়
            d.line([(cx - hw * 0.55) * S, (cy + 1.9) * S, cx * S, (cy + 2.5) * S,
                    (cx + hw * 0.55) * S, (cy + 1.9) * S], fill=(124, 78, 66, 90),
                   width=max(1, int(0.9 * S)), joint="curve")
            return

        if v == 3:                           # ই — চওড়া, পাতলা
            rx, ry = hw * (1.02 + 0.10 * amt), 1.3 + 2.6 * amt
        elif v == 4:                         # ও — গোল, ছোট
            rx, ry = hw * (0.56 + 0.22 * amt), 1.6 + 5.2 * amt
        else:                                # আ — লম্বা
            rx, ry = hw * (0.86 + 0.22 * amt), 1.4 + 6.4 * amt

        cyy = cy + ry * 0.45
        layer = Image.new("RGBA", big.size, (0, 0, 0, 0))
        dl = ImageDraw.Draw(layer)
        dl.ellipse([(cx - rx) * S, (cyy - ry) * S, (cx + rx) * S, (cyy + ry) * S], fill=MOUTH + (255,))
        if ry > 3.0:
            dl.ellipse([(cx - rx * 0.62) * S, (cyy + ry * 0.30) * S,
                        (cx + rx * 0.62) * S, (cyy + ry * 0.98) * S], fill=TONGUE + (255,))
        if ry > 4.0:
            dl.rectangle([(cx - rx * 0.72) * S, (cyy - ry * 0.98) * S,
                          (cx + rx * 0.72) * S, (cyy - ry * 0.62) * S], fill=TEETH + (255,))
        clip = Image.new("L", big.size, 0)
        ImageDraw.Draw(clip).ellipse([(cx - rx) * S, (cyy - ry) * S,
                                      (cx + rx) * S, (cyy + ry) * S], fill=255)
        big.paste(layer, (0, 0), Image.composite(layer.split()[3], Image.new("L", big.size, 0), clip))

    # ------------------------------------------------------------ rig glue
    def op(self, angle):
        """মাথার টুকরোর সাথে মিলে যায় এমন পত্রক — একই পিভট, একই ঘোর।"""
        return RIG._rot(self.render(), self.r.parts["head"]["pivot"], angle)


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    f = Face("arif", over=ARIF)
    print("head", f.W, "x", f.H, "eyeL", f.eye_l, "eyeR", f.eye_r,
          "brow", f.brow, "mouth", f.mouth)
    states = [(0, 0.0, 0.0, (0, 0), 0, 0), (0, 0.0, 0.5, (0, 0), 0, 0),
              (0, 0.0, 1.0, (0, 0), 0, 0), (0, 0.0, 0.0, (-2.2, 0), 0, 0),
              (0, 0.0, 0.0, (2.2, 0.5), 1, 0),
              (2, 0.9, 0.0, (0, 0), 0, 0), (2, 0.4, 0.0, (0, 0), 0.6, 0),
              (3, 0.8, 0.0, (0, 0), 0, 0), (4, 0.8, 0.0, (0, 0), 0, 0),
              (1, 0.5, 0.3, (0, 0), 0, 0), (2, 0.7, 0.0, (0, 0), 0, 1.0)]
    tiles = []
    for st in states:
        v, amt, bl, gz, br, sm = st
        im = f.render(v=v, amt=amt, blink=bl, gaze=gz, brow=br, smile=sm).convert("RGBA")
        bg = Image.new("RGB", im.size, (34, 40, 48))
        bg.paste(im.convert("RGB"), (0, 0), im.split()[3])
        k = 3
        tiles.append(bg.resize((im.width * k, im.height * k), Image.NEAREST))
    cols = 6
    w, h = tiles[0].size
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (12, 14, 18))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
    sheet.save(os.path.join(BUILD, "faceqa.png"))
    print("faceqa.png", sheet.size)
