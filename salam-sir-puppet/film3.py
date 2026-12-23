"""film3 — «সালাম, স্যার» পর্ব ১, সিনেম্যাটিক কাট (প্লেট + ঠোঁট + টাইপোগ্রাফি)।

    python3 film3.py --still wind,mirror     # ফ্রেম পরীক্ষা → build/still-*.png
    python3 film3.py --shot back,office      # শট রেন্ডার → build/parts/*.mp4
    python3 film3.py --all                   # সব শট
    python3 film3.py --build                 # concat + অডিও → mp4
"""

import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
from btext import B          # noqa: E402
import film as F            # noqa: E402


def _vpath(k):
    """কণ্ঠের ফাইল — এই ফোল্ডার আগে, তারপর flat/audio।"""
    for base in (os.path.join(HERE, "audio"), os.path.join(HERE, "..", "flat", "audio")):
        for ext in (".mp3", ".wav"):
            p = os.path.join(base, k + ext)
            if os.path.exists(p):
                return p
    return None


F.voice_path = _vpath
import plate as P           # noqa: E402
import vo as VO            # noqa: E402

W, H, FPS = 1080, 1920, 24
BUILD = os.path.join(HERE, "build")
PARTS = os.path.join(BUILD, "parts")
os.makedirs(PARTS, exist_ok=True)


# ---------------------------------------------------------------- কার্ড
def draw_title(tl, dur):
    im = Image.new("RGBA", (W, H), (7, 8, 10, 255))
    u = min(1.0, tl / 1.2)
    bg = Image.new("RGB", (W, H), (10, 13, 17))
    im.alpha_composite(bg.convert("RGBA"))
    y = 760
    t = B().image("সালাম, স্যার", 132, (238, 232, 220, int(255 * u)))
    im.alpha_composite(t, ((W - t.width) // 2, y))
    ImageDraw.Draw(im).line([(W // 2 - 90, y + 214), (W // 2 + 90, y + 214)],
                            fill=(168, 58, 48, int(220 * u)), width=3)
    s = B().image("একটি থ্রিলার", 40, (176, 168, 158, int(235 * u)))
    im.alpha_composite(s, ((W - s.width) // 2, y + 254))
    s2 = B().image("পর্ব ১  ·  “ড্রাইভার”", 34, (128, 122, 116, int(220 * u)))
    im.alpha_composite(s2, ((W - s2.width) // 2, y + 316))
    return im


def draw_black(tl, dur):
    return Image.new("RGBA", (W, H), (5, 6, 8, 255))


def draw_next(tl, dur):
    im = Image.new("RGBA", (W, H), (6, 7, 9, 255))
    u = min(1.0, tl / 0.8)
    t = B().image("পর্ব ২", 92, (232, 226, 214, int(250 * u)))
    im.alpha_composite(t, ((W - t.width) // 2, 820))
    ImageDraw.Draw(im).line([(W // 2 - 70, 936), (W // 2 + 70, 936)],
                            fill=(168, 58, 48, int(200 * u)), width=2)
    s = B().image("“নকল সই”", 46, (172, 164, 154, int(230 * u)))
    im.alpha_composite(s, ((W - s.width) // 2, 968))
    s2 = B().image("আগামীকাল", 34, (120, 114, 108, int(210 * u)))
    im.alpha_composite(s2, ((W - s2.width) // 2, 1054))
    return im


def draw_end(tl, dur):
    im = Image.new("RGBA", (W, H), (6, 7, 9, 255))
    y = 800
    t = B().image("সালাম, স্যার", 66, (226, 220, 210, 240))
    im.alpha_composite(t, ((W - t.width) // 2, y))
    for i, s in enumerate(["কণ্ঠ  ·  বর্ণনাকারী ও শিকদার",
                           "ছবি ও মোশন  ·  নিজস্ব ইঞ্জিন"]):
        x = B().image(s, 30, (128, 122, 116, 210))
        im.alpha_composite(x, ((W - x.width) // 2, y + 120 + i * 58))
    r = B().image("ধন্যবাদ", 40, (172, 164, 154, 230))
    im.alpha_composite(r, ((W - r.width) // 2, y + 290))
    return im


_PHOTO = {}


def _passport():
    """আরিফের মুখ → পাসপোর্ট সাইজের সাদামাটা ছবি।"""
    if "p" in _PHOTO:
        return _PHOTO["p"]
    src = os.path.join(HERE, "build/cast-arif.png")
    if not os.path.exists(src):
        _PHOTO["p"] = None
        return None
    im = Image.open(src).convert("RGB")
    w, h = im.size
    crop = im.crop((int(w * 0.16), int(h * 0.04), int(w * 0.80), int(h * 0.40)))
    crop = crop.resize((220, 200), Image.LANCZOS).convert("L").convert("RGB")
    a = np.asarray(crop).astype(np.float32)
    a = a * np.array([1.02, 0.99, 0.94]) + 6
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    out = Image.blend(out, crop, 0.25)
    _PHOTO["p"] = out
    return out


def draw_idcard(tl, dur):
    bg = Image.new("RGBA", (W, H), (9, 10, 12, 255))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gl)
    for x, y, r, c in [(200, 300, 230, (34, 62, 74)), (900, 460, 260, (66, 46, 26)),
                       (520, 1700, 340, (24, 44, 52))]:
        for k in range(6, 0, -1):
            gd.ellipse([x - r * k / 6, y - r * k / 6, x + r * k / 6, y + r * k / 6],
                       fill=tuple(c) + (16,))
    bg.alpha_composite(gl.filter(ImageFilter.GaussianBlur(90)))
    cw, ch = 640, 400
    c = Image.new("RGBA", (cw, ch), (224, 218, 206, 255))
    cd = ImageDraw.Draw(c)
    cd.rectangle([0, 0, cw, 92], fill=(28, 60, 68, 255))
    hd = B().image("ঢাকা মেট্রো পরিবহন", 34, (232, 228, 218, 255))
    c.alpha_composite(hd, (22, 26))
    cd.rectangle([26, 116, 246, 316], fill=(56, 60, 64, 255))
    ph = _passport()
    if ph is not None:
        c.alpha_composite(ph.convert("RGBA"), (26, 116))
    for i, s in enumerate(["কবির হোসেন", "পদ  ·  ড্রাইভার", "মেট্রো গ-১১-২৩৪৫"]):
        t = B().image(s, 36 if i == 0 else 27, (28, 30, 34, 255))
        c.alpha_composite(t, (272, 124 + i * 62))
    cd.line([(272, 300), (cw - 30, 300)], fill=(118, 114, 106, 255), width=2)
    sg = B().image("স্বাক্ষর", 22, (96, 94, 90, 255))
    c.alpha_composite(sg, (272, 314))
    sheen = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    ImageDraw.Draw(sheen).polygon([(0, 120), (260, 0), (420, 0), (0, 320)],
                                  fill=(255, 255, 255, 24))
    c.alpha_composite(sheen)
    rot = c.rotate(-6.0, resample=Image.BICUBIC, expand=True)
    z = 1.34 + 0.16 * (tl / max(0.01, dur))
    rot = rot.resize((int(rot.width * z), int(rot.height * z)), Image.LANCZOS)
    bg.alpha_composite(rot, ((W - rot.width) // 2, 620))
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([80, 1080, W - 60, 1440], fill=(0, 0, 0, 130))
    bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(55)))
    v = 0.5 + 0.5 * min(1.0, tl / 0.6)
    return Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 255)), bg, v)


# ---------------------------------------------------------------- শট-তালিকা
def S(name, dur, plate=None, cam=(1.02, 1.14, 0.50, 0.50, 0.30, 0.32),
      vo=None, vo_at=0.65, talk=None, rain=0, seed=3, draw=None,
      fade_in=0.0, fade_out=0.0, lines=None, label="সালাম, স্যার", overlay=None, note=False, sweep=0.0, smoke=0.0, blink=None):
    return dict(name=name, dur=dur, plate=plate, cam=cam, vo=vo, vo_at=vo_at, talk=talk,
                rain=rain, seed=seed, draw=draw, fade_in=fade_in, fade_out=fade_out,
                lines=lines, label=label, overlay=overlay,
                sweep=sweep, smoke=smoke, blink=blink)


def timeline():
    T = _timeline()
    for sc in T:
        need = VO.need(sc["name"])
        if need:
            sc["dur"] = round(max(sc["dur"], need + 0.15), 2)
    return T


def _timeline():
    return [
        S("wind", 3.0, "build/plate-wind.png", (1.04, 1.18, 0.50, 0.52, 0.52, 0.46),
          rain=46, seed=5, fade_in=0.8, sweep=0.10),
        S("mirror", 8.2, "build/probe-mirror.png", (1.10, 1.40, 0.50, 0.49, 0.24, 0.20),
          vo="k1", vo_at=0.75, rain=24, seed=7, sweep=0.11, blink="build/blink-mirror.png"),
        S("title", 2.4, draw=draw_title, fade_in=0.3, fade_out=0.4, sweep=0.14),
        S("tv", 5.4, "build/plate-tv.png", (1.02, 1.18, 0.50, 0.50, 0.50, 0.44),
          vo="k2", vo_at=0.50, blink="build/blink-tv.png"),
        S("arrest", 7.0, "build/plate-arrest.png", (1.06, 1.26, 0.48, 0.50, 0.52, 0.46),
          rain=70, seed=9, sweep=0.06, blink="build/blink-arrest.png"),
        S("jail", 7.2, "build/plate-jail.png", (1.24, 1.38, 0.58, 0.575, 0.405, 0.395),
          vo="k3", vo_at=0.35, smoke=0.05, blink="build/blink-jail.png"),
        S("jail2", 5.8, "build/plate-jail.png", (1.12, 1.26, 0.50, 0.52, 0.50, 0.47), blink="build/blink-jail.png"),
        S("shave", 5.2, "build/plate-shave.png", (1.04, 1.22, 0.50, 0.50, 0.50, 0.44),
          vo="k4", vo_at=0.50, blink="build/blink-shave.png"),
        S("idcard", 4.0, draw=draw_idcard),
        S("office", 7.0, "build/plate-office.png", (1.04, 1.20, 0.50, 0.46, 0.50, 0.46),
          vo="sik_a", vo_at=0.60, talk="build/plate-office-talk.png", smoke=0.20, sweep=0.04, blink="build/blink-office.png"),
        S("dash", 6.2, "build/plate-dash.png", (1.06, 1.24, 0.50, 0.50, 0.60, 0.56),
          vo="k5", vo_at=0.50, rain=18, seed=13, sweep=0.09),
        S("file", 10.0, "build/plate-file.png", (1.02, 1.16, 0.50, 0.46, 0.58, 0.54),
          vo="k7", vo_at=0.75, smoke=0.10),
        S("note", 5.2, draw=draw_note, lines=["এই লেখাটা… মামার।"]),
        S("phone", 5.6, "build/plate-phone.png", (1.08, 1.22, 0.50, 0.50, 0.48, 0.44)),
        S("back", 8.6, "build/plate-back.png", (1.06, 1.24, 0.50, 0.50, 0.54, 0.50),
          vo="sik_b", vo_at=0.70, talk="build/plate-back-talk.png", rain=14, seed=17,
          sweep=0.10, smoke=0.06, blink="build/blink-back.png"),
        S("silence", 3.0, "build/probe-mirror.png", (1.55, 1.78, 0.50, 0.50, 0.245, 0.235),
          rain=10, seed=19),
        S("reveal", 9.0, "build/probe-reveal.png", (1.14, 1.44, 0.50, 0.50, 0.50, 0.44),
          vo="k9", vo_at=0.75, rain=16, seed=23, sweep=0.05, blink="build/blink-reveal.png"),
        S("black", 1.6, draw=draw_black, fade_in=0.2, fade_out=0.2),
        S("next", 5.0, draw=draw_next, fade_in=0.4, fade_out=0.4, sweep=0.16),
        S("end", 5.4, draw=draw_end, fade_in=0.5, fade_out=0.6, sweep=0.14),
    ]


# ---------------------------------------------------------------- সাবটাইটেল
def line_slots(sc):
    """[(start, end, text, speaker)] — কণ্ঠের আসল দৈর্ঘ্য থেকে।"""
    out = []
    for start, d, text, who, key in VO.plan(sc["name"]):
        out.append((start, start + d, text, who))
    if not out and sc.get("lines"):
        start = max(0.5, sc.get("vo_at", 0.6) - 0.2)
        span = max(1.0, sc["dur"] - start - 0.25)
        for i, x in enumerate(sc["lines"]):
            d = span / len(sc["lines"])
            out.append((start + i * d, start + (i + 1) * d, x, "arif"))
    return out


def _wrap(text, size, maxw=940):
    """লম্বা লাইন ভেঙে সর্বোচ্চ দুই লাইন — একই মাপে, সিনেমার রীতি।"""
    im = B().image(text, size, (255, 255, 255, 255))
    if im.width <= maxw:
        return [text]
    words = text.split(" ")
    best, bi = None, 1
    for i in range(1, len(words)):
        a = " ".join(words[:i])
        b = " ".join(words[i:])
        w = max(B().image(a, size, (255, 255, 255, 255)).width,
                B().image(b, size, (255, 255, 255, 255)).width)
        if best is None or w < best:
            best, bi = w, i
    return [" ".join(words[:bi]), " ".join(words[bi:])]


def subs(im, text, label, alpha=1.0, size=44, y=1566, col=(198, 56, 46)):
    if alpha <= 0.02:
        return
    lines = _wrap(text, size)
    imgs = [B().image(ln, size, (250, 246, 236, 255)) for ln in lines]
    lh = int(size * 1.36)
    y0 = y - (len(imgs) - 1) * lh
    scrim = Image.new("RGBA", (W, 380), (0, 0, 0, 0))
    dd = ImageDraw.Draw(scrim)
    for i in range(380):
        dd.line([(0, i), (W, i)], fill=(3, 4, 7, int(172 * alpha * (i / 380) ** 1.6)))
    im.alpha_composite(scrim, (0, H - 380))
    top = y0
    for k, s in enumerate(imgs):
        x = (W - s.width) // 2
        yy = y0 + k * lh
        if k == 0:
            ImageDraw.Draw(im).rectangle([x - 27, yy + 8, x - 23, yy + s.height - 8],
                                         fill=tuple(col) + (int(255 * alpha),))
        if alpha < 1:
            s = s.copy()
            s.putalpha(s.split()[-1].point(lambda v: int(v * alpha)))
        sh = B().image(lines[k], size, (0, 0, 0, int(170 * alpha)))
        im.alpha_composite(sh, (x + 2, yy + 3))
        im.alpha_composite(s, (x, yy))
    if label:
        lab = B().image(label, 21, tuple(col) + (int(225 * alpha),))
        first = imgs[0]
        im.alpha_composite(lab, ((W - first.width) // 2, top - 36))


def draw_note(tl, dur):
    """কাগজের চিরকুট — বাতির আলোয়, হাতে লেখা।"""
    bg = Image.new("RGB", (W, H), (8, 7, 6))
    # ঘরের আলো (উপর-বাঁ)
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gl)
    for x, y, r, c in [(420, 760, 1000, (74, 48, 20)), (900, 1500, 600, (16, 20, 26))]:
        for k in range(10, 0, -1):
            gd.ellipse([x - r * k / 10, y - r * k / 10, x + r * k / 10, y + r * k / 10],
                       fill=tuple(c) + (11,))
    bg = Image.alpha_composite(bg.convert("RGBA"), gl.filter(ImageFilter.GaussianBlur(150)))

    pw, ph = 960, 660
    paper = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    pd = ImageDraw.Draw(paper)
    pd.polygon([(10, 6), (pw - 16, 0), (pw - 4, ph - 10), (0, ph - 2)],
               fill=(210, 198, 172, 255))
    # কাগজের দানা
    rnd = np.random.default_rng(5)
    fib = (rnd.normal(0, 1, (ph, pw)) * 9).astype(np.int16)
    base = np.asarray(paper.convert("RGB")).astype(np.int16)
    mask = np.asarray(paper.split()[-1], np.int16)[..., None] // 255
    base = np.clip(base + fib[..., None] * mask, 0, 255).astype(np.uint8)
    paper = Image.fromarray(np.dstack([base, np.asarray(paper.split()[-1])]), "RGBA")
    # হালকা দাগ
    d2 = ImageDraw.Draw(paper)
    for i in range(14):
        x0 = (i * 173 + 40) % (pw - 60)
        y0 = (i * 291 + 30) % (ph - 40)
        d2.line([(x0, y0), (x0 + 7, y0 + 1)], fill=(192, 180, 156, 60), width=1)
    # কালি
    words = [("কাজ শেষ।", 62, 88, 96), ("টাকা পাঠিয়ে দিও।", 62, 88, 216)]
    for text, size, x, y in words:
        t = B().image(text, size, (32, 38, 74, 255))
        paper.alpha_composite(t, (x, y))
    t2 = B().image("— মামা", 46, (32, 38, 74, 255))
    paper.alpha_composite(t2, (88, 348))
    # সই — দুটো লুপ
    ink = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    idr = ImageDraw.Draw(ink)
    pts = []
    for i in range(40):
        t = i / 39.0
        pts.append((110 + t * 330, 520 - 34 * np.sin(t * 6.2) - 18 * np.sin(t * 13.0)))
    idr.line([(float(a), float(b)) for a, b in pts], fill=(32, 38, 74, 225), width=5,
             joint="curve")
    tail = [(440 + i * 7, 512 + 16 * np.sin(i * 0.5)) for i in range(18)]
    idr.line([(float(a), float(b)) for a, b in tail], fill=(32, 38, 74, 225), width=4,
             joint="curve")
    paper.alpha_composite(ink.filter(ImageFilter.GaussianBlur(0.8)))

    # ভাঁজের ছায়া + প্রান্তের অন্ধকার
    sh = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    ImageDraw.Draw(sh).polygon([(0, 0), (pw, 0), (pw, 40), (0, 26)], fill=(0, 0, 0, 26))
    paper.alpha_composite(sh)
    k = 60
    grad = Image.new("L", (pw, ph), 0)
    gdr = ImageDraw.Draw(grad)
    for i in range(k):
        gdr.rectangle([i, i, pw - i, ph - i], outline=int(120 * (1 - i / k)))
    paper = Image.composite(Image.new("RGBA", paper.size, (24, 16, 10, 255)), paper,
                            grad.point(lambda v: v // 3))

    paper = paper.rotate(-4.0, resample=Image.BICUBIC, expand=True, fillcolor=(0, 0, 0, 0))
    u = tl / max(0.01, dur)
    z = 1.0 + 0.06 * u
    paper = paper.resize((int(paper.width * z), int(paper.height * z)), Image.LANCZOS)
    # নরম ছায়া
    drop = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(drop).polygon([(220, 700), (880, 660), (900, 1260), (200, 1300)],
                                 fill=(0, 0, 0, 150))
    bg.alpha_composite(drop.filter(ImageFilter.GaussianBlur(46)))
    bg.alpha_composite(paper, ((W - paper.width) // 2 + int(16 * u), 640))
    return bg


def draw_hand(im, tl):
    u = min(1.0, tl / 2.4)
    ink = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    n = int(24 * u) + 2
    pts = [(300 + 20 * np.sin(i * 0.42) + i * 13, 1300 + 26 * np.sin(i * 0.30 + 1.0))
           for i in range(n)]
    if len(pts) > 2:
        ImageDraw.Draw(ink).line([(float(a), float(b)) for a, b in pts],
                                 fill=(38, 52, 96, 220), width=5, joint="curve")
    if u > 0.5:
        u2 = (u - 0.5) / 0.5
        pts2 = [(300 + 8 * np.cos(i * 0.7) + i * 7.0, 1400 + 12 * np.sin(i * 0.5))
                for i in range(int(40 * u2) + 2)]
        if len(pts2) > 2:
            ImageDraw.Draw(ink).line([(float(a), float(b)) for a, b in pts2],
                                     fill=(26, 32, 42, 210), width=4, joint="curve")
    im.alpha_composite(ink.filter(ImageFilter.GaussianBlur(0.7)))


# ---------------------------------------------------------------- ফ্রেম
_CACHE = {}


def plate_img(path):
    if path not in _CACHE:
        _CACHE[path] = P.load(os.path.join(HERE, path))
    return _CACHE[path]


def scene_mask(sc):
    key = sc["name"] + "|mask"
    if key not in _CACHE and sc.get("talk"):
        _CACHE[key] = P.mouth_mask(plate_img(sc["plate"]), plate_img(sc["talk"]))
    return _CACHE.get(key)


def mouth_env(sc):
    """শটের প্রতি ফ্রেমে মুখ-খোলার মাত্রা — লাইন-ধরে, ফাঁকা জায়গায় শূন্য।"""
    key = sc["name"] + "|env3"
    if key not in _CACHE:
        _CACHE[key] = VO.env(sc["name"], sc["dur"] + 0.5, FPS)
    return _CACHE[key]


def blink_mask(sc):
    key = sc["name"] + "|blinkmask"
    if key not in _CACHE:
        a = plate_img(sc["plate"])
        b = plate_img(sc["blink"])
        d = np.abs(np.asarray(a, np.int16) - np.asarray(b, np.int16)).max(-1)
        m = (d > 14).astype(np.uint8) * 255
        _CACHE[key] = (Image.fromarray(m, "L").filter(ImageFilter.MaxFilter(7))
                       .filter(ImageFilter.GaussianBlur(3.0)))
    return _CACHE[key]


def blink_times(sc):
    key = sc["name"] + "|blinkt"
    if key not in _CACHE:
        rnd = np.random.default_rng(abs(hash(sc["name"])) % 997)
        ts, t = [], 0.85 + 0.9 * rnd.random()
        while t < sc["dur"] - 0.4:
            ts.append(float(t))
            t += 3.0 + 2.6 * rnd.random()
        _CACHE[key] = ts
    return _CACHE[key]


def blink_amount(sc, tl):
    if not sc.get("blink"):
        return 0.0
    for t0 in blink_times(sc):
        u = (tl - t0) / 0.19
        if 0.0 <= u <= 1.0:
            return float(np.sin(np.pi * u) ** 0.75)
    return 0.0


def _subs_for(sc, tl, im):
    for a, b, text, who in line_slots(sc):
        if a <= tl <= b:
            fin = min(1.0, (tl - a) / 0.26) * min(1.0, (b - tl) / 0.20)
            sp = VO.SPEAKER.get(who, VO.SPEAKER["arif"])
            subs(im, text, sp["name"], alpha=max(0.0, fin), col=sp["col"])


def build_frame(sc, tl):
    if sc.get("draw"):
        im = sc["draw"](tl, sc["dur"]).convert("RGBA")
        if sc["name"] != "black":
            im = P.drift(im.convert("RGB"), tl, sc["dur"], zoom=0.065, ax=9.0,
                         ay=11.0).convert("RGBA")
        im = im.convert("RGB")
        if sc.get("sweep"):
            im = P.light_sweep(im, tl + 3.0, seed=abs(hash(sc["name"])) % 11,
                               amp=sc["sweep"], period=7.5)
        im = P.grain(im, seed=int(tl * FPS) + 7, amount=5)
        im = im.convert("RGBA")
        _subs_for(sc, tl, im)
        im = im.convert("RGB")
        if sc.get("fade_in"):
            im = Image.blend(Image.new("RGB", im.size, (0, 0, 0)), im,
                             min(1.0, tl / sc["fade_in"]))
        if sc.get("fade_out"):
            im = Image.blend(Image.new("RGB", im.size, (0, 0, 0)), im,
                             min(1.0, max(0.0, (sc["dur"] - tl) / sc["fade_out"])))
        return im
    src = plate_img(sc["plate"])
    z0, z1, fx0, fx1, fy0, fy1 = sc["cam"]
    k = P.ease(tl / sc["dur"])
    zoom = (z0 + (z1 - z0) * k) * (1.0 + P.handheld(tl, 0.0018))
    fx, fy = fx0 + (fx1 - fx0) * k, fy0 + (fy1 - fy0) * k
    im = P.crop_frame(src, zoom, fx, fy, (W, H)).convert("RGB")
    im = P.parallax(im, tl, seed=abs(hash(sc["name"])) % 97,
                    ax=7.0 if sc["dur"] > 6 else 4.5,
                    ay=9.0 if sc["dur"] > 6 else 6.0).convert("RGBA")
    if sc.get("talk") and os.path.exists(os.path.join(HERE, sc["talk"])):
        env = mouth_env(sc)
        f = int(tl * FPS)
        if env is not None and len(env):
            v = float(env[min(f, len(env) - 1)])
            prev = float(env[max(0, min(f - 1, len(env) - 1))])
            nxt = float(env[min(f + 1, len(env) - 1)])
            v = (prev + 2 * v + nxt) / 4.0                     # স্মুথ
            a = max(0.0, min(1.0, (v - 0.10) / 0.42))          # ধারাবাহিক খোলা
            if a > 0.02:
                tk = P.crop_frame(plate_img(sc["talk"]), zoom, fx, fy, (W, H))
                tk = P.parallax(tk, tl, seed=abs(hash(sc["name"])) % 97,
                                ax=7.0 if sc["dur"] > 6 else 4.5,
                                ay=9.0 if sc["dur"] > 6 else 6.0)
                m = P.crop_frame(scene_mask(sc).convert("RGB"), zoom, fx, fy,
                                 (W, H)).convert("L")
                m = m.point(lambda v: 255 if v > 96 else 0).filter(ImageFilter.GaussianBlur(2.0))
                blended = Image.blend(im.convert("RGB"), tk, a)
                im = Image.composite(blended, im.convert("RGB"), m).convert("RGBA")
    if sc.get("blink") and os.path.exists(os.path.join(HERE, sc["blink"])):
        b = blink_amount(sc, tl)
        if b > 0.02:
            bl = P.crop_frame(plate_img(sc["blink"]), zoom, fx, fy, (W, H))
            bl = P.parallax(bl, tl, seed=abs(hash(sc["name"])) % 97,
                            ax=7.0 if sc["dur"] > 6 else 4.5,
                            ay=9.0 if sc["dur"] > 6 else 6.0)
            m = P.crop_frame(blink_mask(sc).convert("RGB"), zoom, fx, fy,
                             (W, H)).convert("L")
            m = m.point(lambda v: int(v * b))
            im = Image.composite(bl, im.convert("RGB"), m).convert("RGBA")
    if sc.get("smoke"):
        im = P.smoke(im.convert("RGB"), tl, seed=abs(hash(sc["name"])) % 13,
                     alpha=sc["smoke"]).convert("RGBA")
    if sc.get("sweep"):
        im = P.light_sweep(im.convert("RGB"), tl + abs(hash(sc["name"])) % 7,
                           seed=abs(hash(sc["name"])) % 11,
                           amp=sc["sweep"]).convert("RGBA")
    if sc.get("overlay") == "hand":
        draw_hand(im, tl)
    if sc["rain"]:
        im.alpha_composite(P.rain((W, H), tl + 9.0, seed=sc["seed"], n=200,
                                  alpha=sc["rain"]))
    im = im.convert("RGB")
    im = P.grade(im)
    im = P.vignette(im)
    im = im.convert("RGBA")
    _subs_for(sc, tl, im)
    im = im.convert("RGB")
    im = P.grain(im, seed=int(tl * FPS) + (abs(hash(sc["name"])) % 1000), amount=5)
    if sc.get("fade_in"):
        im = Image.blend(Image.new("RGB", im.size, (0, 0, 0)), im,
                         min(1.0, tl / sc["fade_in"]))
    if sc.get("fade_out"):
        im = Image.blend(Image.new("RGB", im.size, (0, 0, 0)), im,
                         min(1.0, max(0.0, (sc["dur"] - tl) / sc["fade_out"])))
    return im


# ---------------------------------------------------------------- রেন্ডার
def render_shot(sc, out_w=1080):
    ff = P.ffmpeg()
    out_h = int(out_w * H / W)
    path = os.path.join(PARTS, sc["name"] + ".mp4")
    n = int(round(sc["dur"] * FPS))
    enc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{out_w}x{out_h}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "23",
                            "-maxrate", "4M", "-bufsize", "8M",
                            "-pix_fmt", "yuv420p", path], stdin=subprocess.PIPE)
    for f in range(n):
        im = build_frame(sc, f / FPS)
        enc.stdin.write(im.resize((out_w, out_h), Image.LANCZOS).tobytes())
    enc.stdin.close()
    enc.wait()
    print("  ✓", sc["name"], n, "frames", os.path.getsize(path) // 1024, "KB", flush=True)


def audio_for(T):
    path = os.path.join(BUILD, "audio3.wav")
    return VO.mix([(s["name"], s["dur"]) for s in T], path)


def build():
    T = timeline()
    missing = [s["plate"] for s in T if s.get("plate") and not s.get("draw")
               and not os.path.exists(os.path.join(HERE, s["plate"]))]
    if missing:
        print("⚠ প্লেট নেই:", missing)
    lst = os.path.join(PARTS, "list.txt")
    with open(lst, "w") as f:
        for s in T:
            f.write("file '%s'\n" % os.path.join(PARTS, s["name"] + ".mp4"))
    ff = P.ffmpeg()
    master = os.path.join(HERE, "salam-sir-p2-cine-1080x1920.mp4")
    aud = audio_for(T)
    subprocess.run([ff, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-i", aud, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", master], check=True)
    small = os.path.join(HERE, "salam-sir-p2-cine-720x1280.mp4")
    subprocess.run([ff, "-y", "-v", "error", "-i", master, "-vf", "scale=720:1280",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "25",
                    "-maxrate", "2.2M", "-bufsize", "4.5M", "-c:a", "copy",
                    "-movflags", "+faststart", small], check=True)
    print("→", master, os.path.getsize(master) // 1024, "KB")
    print("→", small, os.path.getsize(small) // 1024, "KB")


def main():
    args = sys.argv[1:]
    T = timeline()
    if "--shot" in args:
        want = args[args.index("--shot") + 1].split(",")
        for sc in T:
            if sc["name"] in want:
                render_shot(sc)
    elif "--all" in args:
        for sc in T:
            if sc.get("plate") and not os.path.exists(os.path.join(HERE, sc["plate"])):
                print("skip (no plate):", sc["name"])
                continue
            render_shot(sc)
    elif "--build" in args:
        build()
    elif "--still" in args:
        want = args[args.index("--still") + 1].split(",")
        for sc in T:
            if sc["name"] in want:
                for i, frac in enumerate((0.30, 0.75)):
                    im = build_frame(sc, sc["dur"] * frac)
                    p = os.path.join(BUILD, "still-%s-%d.png" % (sc["name"], i))
                    im.save(p)
                    print("→", p)


if __name__ == "__main__":
    main()
