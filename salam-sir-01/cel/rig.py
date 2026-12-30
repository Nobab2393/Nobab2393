"""পাপেট রিগ — সত্যিকারের জয়েন্ট: কাঁধ, কনুই, কোমর, হাঁটু, গলা।

একটা T-পোজ ছবি থেকে দশ টুকরো শরীর, আর ফরোয়ার্ড কিনেমেটিক্স: কনুই ঘোরালে হাত সরে যায়,
কাঁধ ঘোরালে কনুইও সাথে যায়। প্রতি জয়েন্টে একটা গোল "বল" বসানো হয় — কাটা ঢাকে, আর পাপেটের
মতো দেখায়।

    armL / armR    কাঁধের কোণ   ০ = T-পোজ, +৯০ = নিচে
    elbowL/elbowR  কনুইয়ের ভাঁজ ০ = সোজা, + = ভেতরে ভাঁজ
    thighL/thighR  কোমরের কোণ
    kneeL/kneeR    হাঁটুর ভাঁজ
    head, lean     গলা ও কোমর
"""

import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CHAR = os.path.join(HERE, "char")


def keyed(name):
    p = os.path.join(CHAR, name + ".png")
    im = Image.open(p).convert("RGBA")
    a = np.asarray(im).astype(np.int16)
    h, w = a.shape[:2]
    border = np.concatenate([a[2, :, :3], a[h - 3, :, :3], a[:, 2, :3], a[:, w - 3, :3]])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((a[..., :3] - bg) ** 2).sum(2))
    alpha = np.clip((dist - 30.0) / 26.0, 0, 1) * 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = np.maximum(r, b)
    spill = (g > mx + 6) & (alpha > 0)
    a[..., 1] = np.where(spill, mx + (g - mx) // 4, g)
    # সবুজ স্ক্রিনের আভা কিনারায় লেগে থাকে — যেখানে G বেশি, সেখানে R/B-এর সাথে মিলিয়ে দেওয়া
    mx2 = np.maximum(a[..., 0], a[..., 2])
    greenish = (a[..., 1] - mx2) > 10
    a[..., 1] = np.where(greenish, mx2 + 2, a[..., 1])
    out = Image.fromarray(np.clip(a[..., :3], 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    # ১ পিক্সেল ক্ষয়: সবুজ স্ক্রিনের আভা কিনারায় থাকে না
    al = (Image.fromarray(alpha.astype(np.uint8), "L").filter(ImageFilter.MinFilter(3))
          .filter(ImageFilter.GaussianBlur(0.7)))
    out.putalpha(al)
    bb = al.point(lambda v: 255 if v > 40 else 0).getbbox()
    if bb:
        out = out.crop(bb)
    return out


def _rot(img, pivot, angle):
    """পিভটকে স্থির রেখে ঘোরানো, যথেষ্ট বড় ক্যানভাসে — কিছুই কাটা পড়ে না।"""
    px, py = pivot
    far = max(np.hypot(px, py), np.hypot(img.width - px, py),
              np.hypot(px, img.height - py), np.hypot(img.width - px, img.height - py))
    S = int(np.ceil(2 * far)) + 4
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ox, oy = int(round(S / 2 - px)), int(round(S / 2 - py))
    canvas.paste(img, (ox, oy))
    c = (S / 2, S / 2)
    if abs(angle) > 0.05:
        canvas = canvas.rotate(angle, resample=Image.BICUBIC, center=c)
    return canvas, c


class Rig:
    def __init__(self, name):
        self.name = name
        self.base = keyed(name)
        W, H = self.base.size
        self.W, self.H = W, H
        a = np.asarray(self.base)[..., 3] > 64
        Hh = H

        def extents(row):
            xs = np.where(row)[0]
            return (xs.min(), xs.max()) if len(xs) else (W, 0)

        # হাতের ফলক
        rows = [y for y in range(int(Hh * 0.07), int(Hh * 0.55))
                if extents(a[y])[0] < W * 0.12 or extents(a[y])[1] > W * 0.88]
        self.arm_top, self.arm_bot = (min(rows), max(rows)) if rows else (int(Hh * 0.20), int(Hh * 0.28))
        self.sh_y = (self.arm_top + self.arm_bot) // 2
        self.arm_h = max(10, self.arm_bot - self.arm_top)

        # torso + কুঁচকি
        self.crotch = int(Hh * 0.62)
        for y in range(int(Hh * 0.50), Hh):
            xs2 = np.where(a[y])[0]
            if len(xs2) > 10 and (np.diff(xs2) > 3).sum() >= 1:
                self.crotch = y
                break
        spans = []
        for y in range(self.arm_bot + 10, max(self.arm_bot + 11, self.crotch - 6)):
            x0, x1 = extents(a[y])
            if x1 > x0:
                spans.append((x0, x1))
        if spans:
            self.tl = int(np.median([p[0] for p in spans])) - 3
            self.tr = int(np.median([p[1] for p in spans])) + 3
        else:
            self.tl, self.tr = int(W * 0.35), int(W * 0.65)
        self.mid = (self.tl + self.tr) // 2
        self.knee = self.crotch + int((Hh - self.crotch) * 0.47)
        self.legL_x = int(self.tl + (self.tr - self.tl) * 0.28)
        self.legR_x = int(self.tl + (self.tr - self.tl) * 0.72)
        # কনুই: কাঁধ থেকে হাতের মাঝামাঝি
        self.elbowL_x = int(self.tl - (self.tl - 0) * 0.46)
        self.elbowR_x = int(self.tr + (W - self.tr) * 0.46)

        self.parts = self._cut()
        self.col = self._colours()

    # ------------------------------------------------------------ cutting
    def _piece(self, box, pivot):
        x0, y0, x1, y1 = [int(v) for v in box]
        x0, y0 = max(0, x0), max(0, y0)
        x1, y1 = min(self.W, x1), min(self.H, y1)
        return dict(img=self.base.crop((x0, y0, x1, y1)), ox=x0, oy=y0,
                    pivot=(pivot[0] - x0, pivot[1] - y0),
                    world=pivot)

    def _cut(self):
        p = {}
        at, ab, sy = self.arm_top, self.arm_bot, self.sh_y
        hw = int(max(24, 0.30 * (self.tr - self.tl)))
        p["head"] = self._piece((self.mid - hw, 0, self.mid + hw, at + 2), (self.mid, at))
        p["torso"] = self._piece((self.tl, at - 2, self.tr, self.crotch + 2), (self.mid, at))
        # হাত দুই ভাগে: উপরের বাহু + হাত
        p["armL"] = self._piece((self.elbowL_x - 6, at - 6, self.tl + 4, ab + 6), (self.tl, sy))
        p["foreL"] = self._piece((0, at - 6, self.elbowL_x + 6, ab + 6), (self.elbowL_x, sy))
        p["armR"] = self._piece((self.tr - 4, at - 6, self.elbowR_x + 6, ab + 6), (self.tr, sy))
        p["foreR"] = self._piece((self.elbowR_x - 6, at - 6, self.W, ab + 6), (self.elbowR_x, sy))
        # পা দুই ভাগে
        p["thighL"] = self._piece((0, self.crotch - 2, self.mid, self.knee + 4), (self.legL_x, self.crotch))
        p["shinL"] = self._piece((0, self.knee - 4, self.mid, self.H), (self.legL_x, self.knee))
        p["thighR"] = self._piece((self.mid, self.crotch - 2, self.W, self.knee + 4), (self.legR_x, self.crotch))
        p["shinR"] = self._piece((self.mid, self.knee - 4, self.W, self.H), (self.legR_x, self.knee))
        return p

    def _colours(self):
        def med(key, dark=1.0):
            """জয়েন্টের রঙ — টুকরোর ঠিক জয়েন্টের আশপাশ থেকে নমুনা, যাতে বলটা মিশে যায়।"""
            part = self.parts[key]
            a = np.asarray(part["img"])
            px, py = part["pivot"]
            r = int(max(6, 0.22 * min(part["img"].size)))
            x0, x1 = max(0, int(px - r)), min(a.shape[1], int(px + r))
            y0, y1 = max(0, int(py - r)), min(a.shape[0], int(py + r))
            box = a[y0:y1, x0:x1]
            m = box[..., 3] > 210
            if not m.any():
                m = a[..., 3] > 210
                box = a
                if not m.any():
                    return (40, 40, 46, 255)
            c = np.median(box[..., :3][m], axis=0) * dark
            return tuple(int(v) for v in np.clip(c, 0, 255)) + (255,)
        return dict(arm=med("armL", 0.78), fore=med("foreL", 0.78),
                    trouser=med("thighL", 0.82), shin=med("shinL", 0.82),
                    head=med("head", 0.90), torso=med("torso", 0.96))

    def _limb_r(self, key):
        return max(5, int(self.parts[key]["img"].height * 0.30))

    # ------------------------------------------------------------ posing
    def ops(self, armL=0.0, armR=0.0, elbowL=0.0, elbowR=0.0,
            thighL=0.0, thighR=0.0, kneeL=0.0, kneeR=0.0, head=0.0, lean=0.0):
        """[(টুকরো, x, y)] — আঁকার ক্রমে। পেপার-কাট কম্পোজিটর এটাই ব্যবহার করে।"""
        out = []
        col = self.col
        P = self.parts

        def draw(key, angle, shift=(0, 0), joint=None, jr=0, jc=None, world=None):
            part = P[key]
            img, c = _rot(part["img"], part["pivot"], angle)
            wx = part["ox"] + part["pivot"][0]
            wy = part["oy"] + part["pivot"][1]
            ox = int(round(wx - c[0] + shift[0]))
            oy = int(round(wy - c[1] + shift[1]))
            if joint and jr:
                d = ImageDraw.Draw(img)
                d.ellipse([c[0] - jr, c[1] - jr, c[0] + jr, c[1] + jr], fill=jc)
            out.append((img, ox, oy))

        def swing(world, angle):
            """PIL-এর rotate যেদিকে ঘোরায়, ঠিক সেদিকেই ভেক্টর ঘোরানো।"""
            rad = np.radians(angle)
            c, s_ = np.cos(rad), np.sin(rad)
            return (world[0] * c + world[1] * s_, -world[0] * s_ + world[1] * c)

        def rel(a, b):
            return (a[0] - b[0], a[1] - b[1])

        hip = (self.mid, self.crotch)
        shL = (self.tl, self.sh_y)
        shR = (self.tr, self.sh_y)
        elL = (self.elbowL_x, self.sh_y)
        elR = (self.elbowR_x, self.sh_y)
        knL = (self.legL_x, self.knee)
        knR = (self.legR_x, self.knee)

        # দূরের পা → দূরের হাত → torso → কাছের পা → কাছের হাত → মাথা
        def leg(side, thigh_a, knee_a, hipP):
            t_key, s_key = "thigh" + side, "shin" + side
            a = thigh_a if side == "L" else -thigh_a
            k = knee_a if side == "L" else -knee_a
            draw(t_key, a)                      # কোমরের বল লাগে না — কোট ঢেকে দেয়
            dvec = rel(hipP, hip)
            nd = swing(dvec, a)
            shift = (nd[0] - dvec[0], nd[1] - dvec[1])
            draw(s_key, a + k, shift=shift)

        leg("R", thighR, kneeR, knR)

        def arm(side, arm_a, elbow_a, shP, elP):
            a = arm_a if side == "L" else -arm_a
            e = elbow_a if side == "L" else -elbow_a
            draw("arm" + side, a, joint=True,
                 jr=self._limb_r("arm" + side), jc=col["arm"])
            dvec = rel(elP, shP)
            nd = swing(dvec, a)
            shift = (nd[0] - dvec[0], nd[1] - dvec[1])
            draw("fore" + side, a + e, shift=shift, joint=True,
                 jr=self._limb_r("fore" + side) * 0.92, jc=col["fore"])

        arm("R", armR, elbowR, shR, elR)

        draw("torso", 0)

        arm("L", armL, elbowL, shL, elL)
        leg("L", thighL, kneeL, knL)

        draw("head", head, joint=True, jr=int(self.arm_h * 0.34), jc=col["head"])

        return out, lean

    def pose(self, **kw):
        ops, lean = self.ops(**kw)
        out = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        for img, ox, oy in ops:
            out.alpha_composite(img, (ox, oy))
        if abs(lean) > 0.05:
            out = out.rotate(lean, resample=Image.BICUBIC, center=(self.mid, self.crotch))
        return out


_CACHE = {}


def rig(name):
    if name not in _CACHE:
        _CACHE[name] = Rig(name)
    return _CACHE[name]


if __name__ == "__main__":
    names = ("arif", "sikdar", "baba")
    tiles = []
    for n in names:
        r = rig(n)
        print("%-7s %dx%d arms %d..%d torso %d..%d crotch %d knee %d elbow %d/%d"
              % (n, r.W, r.H, r.arm_top, r.arm_bot, r.tl, r.tr, r.crotch, r.knee,
                 r.elbowL_x, r.elbowR_x))
        tests = [dict(armL=70, armR=70, elbowL=8, elbowR=8),
                 dict(armL=62, armR=96, elbowL=28, elbowR=10, thighL=16, kneeL=26,
                      thighR=-14, kneeR=10, head=-3),
                 dict(armL=88, armR=88, elbowL=14, elbowR=14, thighL=74, kneeL=72,
                      thighR=74, kneeR=72),
                 dict(armL=30, armR=40, elbowL=40, elbowR=36, head=-6)]
        for t in tests:
            p = r.pose(**t)
            h = 300
            w = int(p.width * h / p.height)
            tile = Image.new("RGB", (w, h), (44, 50, 58))
            tile.paste(p.convert("RGB").resize((w, h)), (0, 0), p.split()[3].resize((w, h)))
            tiles.append(tile)
    Wt = sum(t.width for t in tiles) + 6 * (len(tiles) - 1)
    sheet = Image.new("RGB", (Wt, 300), (14, 16, 20))
    x = 0
    for t in tiles:
        sheet.paste(t, (x, 0))
        x += t.width + 6
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    sheet.save(os.path.join(HERE, "build", "poses2.png"))
    print("poses2.png", sheet.size)
