"""কাট-আউট রিগ — একটাই T-পোজ ছবি থেকে আট টুকরো শরীর, আর জয়েন্টে ঘোরানো।

    arif / sikdar / baba  →  মাথা, torso, দুই হাত, দুই থাই, দুই শিন

কোনো ভেক্টর ফাইল নেই; ছবিটাই ভাগ হয় ছুরি দিয়ে, আর কাটা জায়গায় জয়েন্টের রঙ দিয়ে গোল
ভরাট করা হয় — ফ্ল্যাট সেলের সুবিধা এখানেই: রং একটাই, তাই সেলাই দেখা যায় না।
"""

import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CHAR = os.path.join(HERE, "char")


# ------------------------------------------------------------------ key
def keyed(name):
    p = os.path.join(CHAR, name + ".png")
    im = Image.open(p).convert("RGBA")
    if im.size[0] < 2:
        return im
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
    out = Image.fromarray(np.clip(a[..., :3], 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    al = Image.fromarray(alpha.astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.8))
    out.putalpha(al)
    bb = al.point(lambda v: 255 if v > 40 else 0).getbbox()
    if bb:
        out = out.crop(bb)
    return out


# ------------------------------------------------------------------ rig
class Rig:
    """একটা চরিত্রের টুকরো + জয়েন্টের অবস্থান, সবই স্ক্রিন-মাপে।"""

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

        # ১) হাতের ফলক: যে সারিগুলোতে আকৃতি ছবির দু-কিনারা পর্যন্ত পৌঁছায়
        lo, hi = int(Hh * 0.08), int(Hh * 0.55)
        arm_rows = [y for y in range(lo, hi)
                    if extents(a[y])[0] < W * 0.12 or extents(a[y])[1] > W * 0.88]
        if arm_rows:
            self.arm_top, self.arm_bot = min(arm_rows), max(arm_rows)
        else:
            self.arm_top, self.arm_bot = int(Hh * 0.20), int(Hh * 0.28)
        self.sh_y = (self.arm_top + self.arm_bot) // 2
        self.arm_h = max(10, self.arm_bot - self.arm_top)

        # ২) কুঁচকি: ৫০% উচ্চতার নিচে যেখানে প্রথমবার দুটো পা আলাদা
        self.crotch = int(Hh * 0.62)
        for y in range(int(Hh * 0.50), Hh):
            xs2 = np.where(a[y])[0]
            if len(xs2) > 10 and (np.diff(xs2) > 3).sum() >= 1:
                self.crotch = y
                break

        # ৩) torso-র কিনারা: হাতের নিচ থেকে কুঁচকি পর্যন্ত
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
        self.knee = self.crotch + int((Hh - self.crotch) * 0.46)
        self.legL_x = int(self.tl + (self.tr - self.tl) * 0.28)
        self.legR_x = int(self.tl + (self.tr - self.tl) * 0.72)

        self.parts = self._cut()

    def _piece(self, box, pivot):
        x0, y0, x1, y1 = [int(v) for v in box]
        x0, y0 = max(0, x0), max(0, y0)
        x1, y1 = min(self.W, x1), min(self.H, y1)
        im = self.base.crop((x0, y0, x1, y1))
        return dict(img=im, ox=x0, oy=y0, pivot=(pivot[0] - x0, pivot[1] - y0))

    def _cut(self):
        p = {}
        # মাথা: হাতের ফলকের ঠিক উপরে
        hw = int(max(24, 0.30 * (self.tr - self.tl)))
        p["head"] = self._piece((self.mid - hw, 0, self.mid + hw, self.arm_top + 2),
                                (self.mid, self.arm_top))
        # torso: শুধু torso-র স্ট্রিপ — হাত আর পা বাদ
        p["torso"] = self._piece((self.tl, self.arm_top - 2, self.tr, self.crotch + 2),
                                 (self.mid, self.arm_top))
        # হাত: ফলকের বাইরের অংশ
        p["armL"] = self._piece((0, self.arm_top - 6, self.tl + 4, self.arm_bot + 6),
                                (self.tl, self.sh_y))
        p["armR"] = self._piece((self.tr - 4, self.arm_top - 6, self.W, self.arm_bot + 6),
                                (self.tr, self.sh_y))
        # পা
        p["thighL"] = self._piece((0, self.crotch - 2, self.mid, self.knee + 2),
                                  (self.legL_x, self.crotch))
        p["shinL"] = self._piece((0, self.knee - 4, self.mid, self.H), (self.legL_x, self.knee))
        p["thighR"] = self._piece((self.mid, self.crotch - 2, self.W, self.knee + 2),
                                  (self.legR_x, self.crotch))
        p["shinR"] = self._piece((self.mid, self.knee - 4, self.W, self.H), (self.legR_x, self.knee))
        return p

    # -------------------------------------------------------- pose
    def _rotate(self, part, angle, colour, radius_px=0):
        """পিভটকে কেন্দ্রে রেখে যথেষ্ট বড় ক্যানভাসে ঘোরানো — কোনো অংশ কাটা পড়ে না।"""
        im = part["img"]
        px, py = part["pivot"]
        far = max(np.hypot(px, py), np.hypot(im.width - px, py),
                  np.hypot(px, im.height - py), np.hypot(im.width - px, im.height - py))
        S = int(np.ceil(2 * far)) + 4
        canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        ox, oy = int(round(S / 2 - px)), int(round(S / 2 - py))
        canvas.paste(im, (ox, oy))
        c = (S / 2, S / 2)
        if colour is not None and radius_px:
            d = ImageDraw.Draw(canvas)
            d.ellipse([c[0] - radius_px, c[1] - radius_px, c[0] + radius_px, c[1] + radius_px],
                      fill=colour)
            canvas.alpha_composite(im, (ox, oy))
        rot = canvas.rotate(angle, resample=Image.BICUBIC, center=c)
        return rot, int(round(part["ox"] + px - S / 2)), int(round(part["oy"] + py - S / 2))

    def pose(self, armL=0.0, armR=0.0, thighL=0.0, shinL=0.0, thighR=0.0, shinR=0.0,
             head=0.0, lean=0.0):
        """সব কোণ ডিগ্রিতে। হাত ০ = T-পোজ, +৯০ = শরীরের পাশে নিচে।"""
        out = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        col = self.joint_colour()
        order = [
            ("thighR", -thighR, col["trouser"]), ("shinR", -shinR, col["trouser"]),
            ("armR", -armR, col["arm"]),
            ("torso", 0, None),
            ("thighL", -thighL, col["trouser"]), ("shinL", -shinL, col["trouser"]),
            ("armL", armL, col["arm"]),
            ("head", head, col["neck"]),
        ]
        for key, ang, c in order:
            part = self.parts[key]
            rad = 0
            if key.startswith("arm"):
                c, rad = col["arm"], self.arm_h * 0.46
            elif key.startswith(("thigh", "shin")):
                c, rad = col["trouser"], (self.knee - self.crotch) * 0.28
            elif key == "head":
                c, rad = col["neck"], self.arm_h * 0.40
            img, ox, oy = self._rotate(part, ang, c, rad)
            out.alpha_composite(img, (ox, oy))
        if abs(lean) > 0.05:
            out = out.rotate(lean, resample=Image.BICUBIC, center=(self.mid, self.crotch))
        return out

    def joint_colour(self):
        """জয়েন্ট পূরণের রঙ — প্রতিটা টুকরোর ভেতরের সবচেয়ে সাধারণ রঙ।"""
        def med(key):
            im = self.parts[key]["img"]
            a = np.asarray(im)
            m = a[..., 3] > 200
            if not m.any():
                return (40, 40, 44, 255)
            px = a[..., :3][m]
            return tuple(int(v) for v in np.median(px, axis=0)) + (255,)
        return dict(arm=med("armL"), neck=med("head"), trouser=med("thighL"))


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
        print("%-7s %dx%d  arms %d..%d  torso %d..%d  crotch %d  knee %d"
              % (n, r.W, r.H, r.arm_top, r.arm_bot, r.tl, r.tr, r.crotch, r.knee))
        for args in (dict(), dict(armL=72, armR=72, thighL=8, thighR=-8),
                     dict(armL=60, armR=100, thighL=24, shinL=30, thighR=-18, shinR=8, head=-4),
                     dict(armL=88, armR=88, thighL=78, shinL=76, thighR=78, shinR=76)):
            p = r.pose(**args)
            h = 300
            w = int(p.width * h / p.height)
            t = Image.new("RGB", (w, h), (44, 50, 58))
            t.paste(p.convert("RGB").resize((w, h)), (0, 0), p.split()[3].resize((w, h)))
            tiles.append(t)
    Wt = sum(t.width for t in tiles) + 6 * (len(tiles) - 1)
    sh = Image.new("RGB", (Wt, 300), (14, 16, 20))
    x = 0
    for t in tiles:
        sh.paste(t, (x, 0))
        x += t.width + 6
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    sh.save(os.path.join(HERE, "build", "poses.png"))
    print("poses.png", sh.size)
