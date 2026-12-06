"""confession_film2 — “কনফেশন পেজের কুত্তা” পার্ট ২/৩ · 1080×1920 · 24 fps

    python3 confession_film2.py --plan      # শট-লিস্ট + মোট দৈর্ঘ্য
    python3 confession_film2.py --stills    # কী-ফ্রেম (লুক চেক)
    python3 confession_film2.py --audio     # build/conf-audio2.wav (+ _fb)
    python3 confession_film2.py --seg a     # শুধু প্রথম অংশ রেন্ডার (render_par2)

কণ্ঠ: voice-73 আরিফ · 74 রাফি · 75 তানিয়া · 76 নুসরাত — লেখা conf2_lines.py-তে,
ক্লিপ build/conf2/*.mp3। সাবটাইটেলও ওই একই লেখা থেকে যায়, তাই ঠিকঠাক মেলে।
"""

import math
import os
import re
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import art  # noqa: E402
import sk  # noqa: E402
import confession_film as CF  # noqa: E402
import conf2_art as A  # noqa: E402
import conf2_lines as L  # noqa: E402
from confession import CAST  # noqa: E402

BUILD = os.path.join(HERE, "build")
CONF = os.path.join(BUILD, "conf2")          # পার্ট ২-এর ক্লিপ
CONF1 = os.path.join(BUILD, "conf")          # পার্ট ১ (কোরাস) থেকে ধার
FB = os.environ.get("CONF_FB") == "1"
W, H, FPS = sk.W, sk.H, sk.FPS
INK = (244, 240, 232)
RED = (232, 74, 64)
XS = CF.XS

LINE_TEXT = {k: v["text"] for k, v in L.LINES.items()}
WHO = {k: v["who"] for k, v in L.LINES.items()}
LABEL = {"arif": "ন্যারেটর", "rafi": "রাফি", "tanya": "তানিয়া", "nusrat": "নুসরাত"}

# এফবি-তে ••• (গালি ঢাকা)
FB_MASK = {
    "n_hook2": "আগের পর্বে চারজন চুক্তি করেছিলাম — যার ফোনে খুঁত পাওয়া যাবে, সে-ই •••। "
               "আজ সকাল নয়টা পনেরো। পোস্টের এক ঘণ্টা আটাশ মিনিট পর। ক্যান্টিনের "
               "টেবিলে চারটা ফোন, সব উপুড়। মাঝখানে একটা সিঙ্গারার প্লেট।",
    "t_line1_2": "ওরে •••, তুই সিঙ্গারা নিয়ে এত সিরিয়াস!",
    "r_line1_2": "চুপ কর, •••! ওগুলো আমার ইনভেস্টমেন্ট!",
    "r_line2_2": "•••! আমার জীবন নষ্ট হচ্ছে! তুই! তুই সেই আপু? •••",
}


# ============================================================ অডিও-সহায়ক
def adur(path, fallback=6.0):
    try:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        out = subprocess.run([ff, "-i", path], capture_output=True, text=True).stderr
        m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", out)
        if not m:
            return fallback
        return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    except Exception:
        return fallback


def _mp3(name, root=CONF):
    return os.path.join(root, name + ".mp3")


def apcm(key, sr=44100):
    """কণ্ঠ → float32 মনো। এফবি হলে *_fb.wav (ভাঙা-বলা + বিপ) আগে খোঁজে।"""
    path = _mp3(key)
    if FB:
        fb = os.path.join(CONF, key + "_fb.wav")
        if os.path.exists(fb):
            path = fb
    if not os.path.exists(path):
        return np.zeros(int(sr * 6.0), np.float32), 6.0
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    raw = subprocess.run([ff, "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr),
                          "-f", "f32le", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    return a, len(a) / sr


_ENV = {}


def env(key):
    if key not in _ENV:
        path = _mp3(key)
        if FB and os.path.exists(os.path.join(CONF, key + "_fb.wav")):
            path = os.path.join(CONF, key + "_fb.wav")
        if os.path.exists(path):
            e = sk.envelope(path, fps=FPS)
            e = np.clip(e / max(1e-6, np.percentile(e, 92)), 0, 1)
        else:
            e = np.zeros(8, np.float32)
        _ENV[key] = e
    return _ENV[key]


def mouth(key, local_t):
    e = env(key)
    k = int(local_t * FPS)
    v = float(e[k]) if 0 <= k < len(e) else 0.0
    return min(1.0, v * 1.45)


def has_voice(key):
    return os.path.exists(_mp3(key)) or (FB and os.path.exists(os.path.join(CONF, key + "_fb.wav")))


# ============================================================ টাইমলাইন
SPECS = [
    dict(k="title", dur=3.2),
    dict(k="tabletop", line="n_hook2", lead=0.55, tail=1.15),
    dict(k="wide", dur=2.8),
    dict(k="screen", view="gallery", line="n_rafi_phone", lead=0.35, tail=0.55),
    dict(k="line", who="tanya", line="t_line1_2", lead=0.18, tail=0.55),
    dict(k="line", who="rafi", line="r_line1_2", lead=0.18, tail=0.62),
    dict(k="screen", view="fakeids", line="n_tania_phone", lead=0.32, tail=0.55),
    dict(k="wide", dur=2.4),
    dict(k="screen", view="chat1", line="n_admin1", lead=0.32, tail=0.62),
    dict(k="line", who="rafi", line="r_line2_2", lead=0.22, tail=0.70),
    dict(k="router", line="n_admin2", lead=0.32, tail=0.85),
    dict(k="clue45", line="n_clue45", lead=0.32, tail=0.70),
    dict(k="laptop", line="n_clue6", lead=0.28, tail=0.55),
    dict(k="call", dur=5.0),
    dict(k="bag", line="nus_cliff", lead=0.85, tail=1.25),
    dict(k="nusrat", dur=2.6),
    dict(k="endcard", dur=4.6),
]

_PLAN = None


def plan():
    global _PLAN
    if _PLAN:
        return _PLAN
    t = 0.0
    out = []
    for sp in SPECS:
        s = dict(sp)
        if sp.get("line"):
            a, d = apcm(sp["line"])
            s["dur"] = sp["lead"] + d + sp["tail"]
            s["a0"] = t + sp["lead"]
            s["alen"] = d
        else:
            s["dur"] = sp["dur"]
            s["alen"] = 0.0
        s["t0"] = t
        s["t1"] = t + s["dur"]
        t += s["dur"]
        out.append(s)
    _PLAN = out
    return out


def total_dur():
    return plan()[-1]["t1"]


def sub_text(key):
    if FB and key in FB_MASK:
        return FB_MASK[key]
    return LINE_TEXT.get(key, "")


# ============================================================ ওভারলে
def _glow_layer(im, box, col, blur=180, alpha=70):
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse(box, fill=tuple(col) + (alpha,))
    return Image.alpha_composite(im.convert("RGBA"), gl.filter(ImageFilter.GaussianBlur(blur)))


def _push(im, u, z0=1.02, z1=1.09):
    sc = z0 + (z1 - z0) * u
    if abs(sc - 1.0) < 1e-4:
        return im
    w2, h2 = int(W * sc), int(H * sc)
    im2 = im.resize((w2, h2), Image.LANCZOS)
    x0, y0 = (w2 - W) // 2, (h2 - H) // 2
    return im2.crop((x0, y0, x0 + W, y0 + H))


def clock_card(im, text="সকাল ৯:১৫", sub="১ ঘণ্টা ২৮ মিনিট পর"):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([70, 150, 470, 300], 18, fill=(10, 12, 16, 214),
                        outline=(196, 52, 44, 255), width=4)
    t1 = sk.B().image(text, 44, (246, 240, 232, 255))
    lay.alpha_composite(t1, (98, 168))
    t2 = sk.B().image(sub, 26, (200, 160, 150, 255))
    lay.alpha_composite(t2, (100, 236))
    return Image.alpha_composite(im.convert("RGBA"), lay)


def badge18(im):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(lay).rounded_rectangle([70, 92, 250, 172], 16, fill=(178, 46, 40, 255))
    lay.alpha_composite(sk.B().image("১৮+", 46, (255, 246, 240, 255)), (100, 104))
    return Image.alpha_composite(im.convert("RGBA"), lay)


def title2_img():
    im = Image.new("RGBA", (W, H), (7, 8, 11, 255))
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(10 + 10 * (1 - u)), int(11 + 8 * (1 - u)),
                                       int(16 + 12 * (1 - u)), 255))
    im = _glow_layer(im, [-200, 500, 1200, 1700], (150, 60, 50), 180, 60)
    im = badge18(im)
    y = 600
    for ln, col, sz in (("কনফেশন পেজের", (246, 240, 232), 84),
                        ("কুত্তা", RED, 130),
                        ("পার্ট ২", (242, 163, 60), 92)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.14)
    sub = sk.B().image("টিএসসি ক্যান্টিন · টেবিল ৩ · ফোন উল্টে দেওয়ার দিন", 30,
                       (168, 178, 196, 255))
    im.alpha_composite(sub, ((W - sub.width) // 2, y + 46))
    warn = sk.B().image("গালি আছে · বন্ধুদের ফাজলামি, কারও প্রতি ঘৃণা নয়", 26,
                        (150, 160, 178, 255))
    im.alpha_composite(warn, ((W - warn.width) // 2, H - 260))
    return im


def endcard2_img():
    im = Image.new("RGBA", (W, H), (6, 6, 8, 255))
    im = _glow_layer(im, [-300, 900, 1300, 2100], (140, 50, 60), 200, 48)
    y = 560
    for ln, col, sz in (("সাদিয়া আসলে কে?", (246, 240, 232), 84),
                        ("ওই ব্যাগের ফোনটা কার?", (232, 120, 96), 62),
                        ("ফাইনাল পার্ট ৩-এর জন্য ফলো করুন", RED, 52)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        if img.width > W - 120:
            img = img.resize((W - 120, int(img.height * (W - 120) / img.width)), Image.LANCZOS)
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.62)
    tag = sk.B().image("পার্ট ২/৩", 34, (150, 160, 178, 255))
    im.alpha_composite(tag, ((W - tag.width) // 2, H - 300))
    return im


def clue_card(im, n, u=1.0):
    body = {
        4: "পোস্ট এসেছে রাত ২:৪৭-এ। গ্রুপ চ্যাটে তখন অ্যাক্টিভ মাত্র দুজন — রাফি আর নুসরাত। "
           "দুজনেই বলল, কোরিয়ান ড্রামা দেখছিলাম।",
        5: "পোস্টে লেখা “বাাল” — মাঝখানে বাড়তি আ-কার। এই ভুলটা গ্রুপে শুধু আরিফ করে।",
        6: "পোস্টের সময় আরিফ হলে ঘুমাচ্ছিল। কিন্তু লগইন টিএসসি থেকে। কেউ মিথ্যা বলছে।",
    }[n]
    lines = CF.wrap_lines(body, 38, W - 210)
    h = 300 + len(lines) * int(38 * 1.34) + 24
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    a = int(240 * u)
    d.rounded_rectangle([56, 168, W - 56, h], 22, fill=(10, 12, 18, a),
                        outline=(196, 52, 44, 255), width=5)
    kl = sk.B().image("ক্লু " + "৪৫৬"[n - 4], 62, RED + (255,))
    lay.alpha_composite(kl, (96, 194))
    CF.text_block(lay, body, 38, (96, 292), W - 210, (238, 232, 224))
    return Image.alpha_composite(im.convert("RGBA"), lay)


def typed_card(im, lines, size=46, top=430, gap=1.5):
    y = top
    for ln, col in lines:
        img = sk.B().image(ln, size, tuple(col) + (255,))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(size * gap)
    return im


def caption(im, text, y=470, size=36, pad=60):
    lines = CF.wrap_lines(text, size, W - 2 * pad - 60)
    h = 50 + len(lines) * int(size * 1.32)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([pad, y, W - pad, y + h], 18, fill=(8, 8, 10, 212))
    yy = y + 24
    for ln in lines:
        img = sk.B().image(ln, size, INK + (255,))
        lay.alpha_composite(img, ((W - img.width) // 2, yy))
        yy += int(size * 1.32)
    return Image.alpha_composite(im.convert("RGBA"), lay)


_ART = {}


def _cached(key, fn):
    """স্ক্রিন/টেবিল/ব্যাগের আর্ট একবার বানিয়ে ক্যাশ — ফ্রেম-রেন্ডার অনেক দ্রুত হয়।"""
    if key not in _ART:
        _ART[key] = fn()
    return _ART[key]


SCREEN_TARGET = {          # view → (কেন্দ্র x, y, শেষ জুম)
    "gallery": (540, 1270, 1.55),      # ফোল্ডার কার্ড «জীবনের সেরা ক্রাশ»
    "fakeids": (540, 480, 1.42),       # শান্তা আপু সারি
    "chat1": (540, 700, 1.38),         # অটো-রিপ্লাই বাবল
}


# ============================================================ ফ্রেম
def _setup(kind, u, t, local, shot):
    """সব শটের সাধারণ পোস্ট: গ্রেড + ভিনিয়েট + গ্রেইন।"""
    pass


def frame(t):
    P = plan()
    shot = next((s for s in P if s["t0"] <= t < s["t1"]), P[-1])
    local = t - shot["t0"]
    kind = shot["k"]
    u = min(1.0, local / max(0.2, shot["dur"]))

    if kind == "title":
        im = _push(title2_img(), min(1.0, local / 0.6), 1.05, 1.0)
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 3, amount=3.2).convert("RGBA")

    elif kind == "tabletop":
        base = _cached("table", A.table_top)
        im = _push(base, u, 1.0, 1.055)
        im = sk.grade(im.convert("RGB"), cold=-0.04, contrast=1.07, sat=1.02)
        im = sk.vignette(im, 0.36)
        im = clock_card(im.convert("RGBA"))
        # প্রথম ফ্রেমে হোয়াইট ফ্ল্যাশ
        if local < 0.14:
            im = Image.alpha_composite(im, Image.new("RGBA", (W, H),
                                                     (255, 250, 240, int(150 * (1 - local / 0.14)))))
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 4, amount=3.0).convert("RGBA")

    elif kind == "wide":
        base = CF.fig_frame(t, scale=2.02, cam=dict(zoom=1.14 + 0.03 * u),
                            faces={k_: dict(brow=0.2, mood=0.1) for k_ in CAST})
        base = sk.grade(base.convert("RGB"), cold=-0.10, contrast=1.07, sat=1.02)
        base = sk.vignette(base, 0.28)
        im = sk.grain(base, seed=int(t * 24) + 5, amount=3.0).convert("RGBA")

    elif kind == "screen":
        base = _cached("scr:" + shot["view"], lambda: A.screen(shot["view"]))
        if shot["view"].startswith("chat"):
            base = base.crop((60, 120, W - 60, H - 60)).resize((W, H), Image.LANCZOS)
        # লম্বা লাইনে দুই ধাপে ক্যামেরা: প্রথমে ধীর পুশ, পরে টার্গেটে জুম
        tgt = SCREEN_TARGET.get(shot["view"])
        if tgt and shot["dur"] > 9.0:
            cx, cy, z = tgt
            if shot["view"].startswith("chat"):
                cx = (cx - 60) * W / (W - 120)
                cy = (cy - 120) * H / (H - 180)
            k = min(1.0, max(0.0, (u - 0.52) / 0.48))
            k = k * k * (3 - 2 * k)
            sc = 1.04 + (z - 1.04) * k
            w2, h2 = int(W * sc), int(H * sc)
            big = base.resize((w2, h2), Image.LANCZOS)
            x0 = int(max(0, min(w2 - W, cx * sc - W / 2)))
            y0 = int(max(0, min(h2 - H, cy * sc - H / 2)))
            im = big.crop((x0, y0, x0 + W, y0 + H))
        else:
            im = _push(base, u, 1.0, 1.06)
        im = sk.vignette(im.convert("RGB"), 0.42)
        im = sk.grain(im, seed=int(t * 24) + 6, amount=2.6).convert("RGBA")

    elif kind == "line":
        who = shot["who"]
        m = mouth(shot["line"], local - shot["lead"]) if has_voice(shot["line"]) else 0.4
        face = dict(mouth=m, nod=0.3 * m, brow=-0.55 if who in ("tanya", "rafi") else -0.15,
                    mood=-0.1 if who == "rafi" else 0.1)
        xs = {who: 520}
        mate = {"tanya": "rafi", "rafi": "tanya"}[who]
        xs[mate] = 1010
        faces = {who: face, mate: dict(turn=-0.42, brow=0.4 if who == "rafi" else -0.2,
                                       mood=0.2)}
        base = CF.fig_frame(t, xs=xs, scale=2.16, cam=dict(zoom=1.12), faces=faces)
        base = sk.grade(base.convert("RGB"), cold=-0.09, contrast=1.08, sat=1.03)
        base = sk.vignette(base, 0.33)
        im = sk.grain(base, seed=int(t * 24) + 7, amount=3.2).convert("RGBA")

    elif kind == "router":
        base = _cached("scr:chat2", lambda: A.screen("chat2"))
        # রাউটার কার্ডে জুম
        frac = min(1.0, max(0.0, (u - 0.45) / 0.55))
        sc = 1.0 + 0.42 * frac
        w2, h2 = int(W * sc), int(H * sc)
        big = base.resize((w2, h2), Image.LANCZOS)
        cx, cy = int(540 * sc), int(1655 * sc)
        x0 = max(0, min(w2 - W, cx - W // 2))
        y0 = max(0, min(h2 - H, cy - H // 2))
        base = big.crop((x0, y0, x0 + W, y0 + H))
        im = sk.vignette(base.convert("RGB"), 0.40)
        im = sk.grain(im, seed=int(t * 24) + 8, amount=2.6).convert("RGBA")

    elif kind == "clue45":
        base = CF.fig_frame(t, scale=1.70, cam=dict(zoom=1.02 + 0.04 * u))
        base = sk.grade(base.convert("RGB"), cold=-0.06, contrast=1.10, sat=1.02)
        base = sk.vignette(base, 0.34)
        # ক্লু ৪ → ৫ সুইচ: লেখার অনুপাতে (সাবটাইটেলও একইভাবে ভাগ হয়)
        txt = LINE_TEXT["n_clue45"]
        cut = txt.index("ক্লু পাঁচ") / len(txt)
        frac = local / max(0.2, shot["alen"] + 0.2)
        n = 4 if frac < cut else 5
        im = clue_card(base, n)
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 9, amount=3.4).convert("RGBA")

    elif kind == "laptop":
        base = _cached("laptop2", lambda: A.laptop(2))
        im = _push(base, u, 1.06, 1.0)
        im = sk.vignette(im.convert("RGB"), 0.46)
        u2 = min(1.0, max(0.0, (local - 0.25) / 0.5))
        im = clue_card(im.convert("RGBA"), 6, u2)
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 10, amount=3.0).convert("RGBA")

    elif kind == "call":
        base = _cached("scr:call_sadiya", lambda: A.screen("call_sadiya"))
        im = _push(base, u, 1.0, 1.05)
        im = sk.vignette(im.convert("RGB"), 0.40)
        # রিংটোনের সঙ্গে স্ক্রিন ফ্ল্যাশ
        fl = 0.5 + 0.5 * math.sin(2 * math.pi * 1.05 * local)
        lay = Image.new("RGBA", (W, H), (150, 30, 60, int(18 + 24 * fl)))
        im = Image.alpha_composite(im.convert("RGBA"), lay)
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 11, amount=3.0).convert("RGBA")

    elif kind == "bag":
        base = _cached("bag", A.bag)
        im = _push(base, u, 1.0, 1.13)
        # ফোনের আলো নিঃশ্বাস নিচ্ছে
        fl = 0.5 + 0.5 * math.sin(2 * math.pi * 0.85 * local)
        gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(gl).ellipse([300, 700, 780, 1180],
                                   fill=(120, 175, 255, int(24 + 30 * fl)))
        im = Image.alpha_composite(im.convert("RGBA"), gl.filter(ImageFilter.GaussianBlur(60)))
        im = sk.vignette(im.convert("RGB"), 0.52)
        im = sk.grain(im, seed=int(t * 24) + 12, amount=3.2).convert("RGBA")

    elif kind == "nusrat":
        xs = {"nusrat": 536}
        faces = {"nusrat": dict(turn=-0.1, mood=0.55, brow=0.15, mouth=0.0)}
        base = CF.fig_frame(t, xs=xs, scale=2.20, cam=dict(zoom=1.04), faces=faces)
        base = sk.grade(base.convert("RGB"), cold=-0.05, contrast=1.12, sat=1.0)
        base = sk.vignette(base, 0.46)
        im = sk.grain(base, seed=int(t * 24) + 13, amount=3.4).convert("RGBA")

    else:  # endcard
        im = endcard2_img()
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 14, amount=3.0).convert("RGBA")

    # ---------------- সাবটাইটেল
    s = subs_for(shot, t)
    if s and kind not in ("title", "endcard"):
        txt, col, lab, a = s
        im = CF.subtitle(im, txt, col, lab, a)
    return im.convert("RGB")


def subs_for(shot, t):
    key = shot.get("line")
    if not key:
        return None
    if t < shot["a0"] - 0.15 or t > shot["a0"] + shot["alen"] + 0.4:
        return None
    text = sub_text(key)
    parts = [p.strip() for p in text.split("।") if p.strip()]
    if not parts:
        return None
    total = sum(len(p) for p in parts) + len(parts)
    t0 = shot["a0"]
    span = shot["alen"] + 0.3
    acc = 0.0
    for p in parts:
        d = (len(p) + 1) / total * span
        if t0 + acc <= t <= t0 + acc + d:
            a = CF.sub_alpha(t, t0 + acc, t0 + acc + d, 0.16)
            col = tuple(CAST[WHO[key]]["col"]) if WHO[key] != "arif" else RED
            return (p + "।", col, LABEL[WHO[key]], a)
        acc += d
    return None


# ============================================================ অডিও
SR = 44100


def _osc(kind, f, tt):
    if kind == "sine":
        return np.sin(2 * np.pi * f * tt)
    if kind == "tri":
        return 2 * np.abs(2 * ((tt * f) % 1.0) - 1) - 1
    return np.sign(np.sin(2 * np.pi * f * tt))


def build_audio(out):
    D = total_dur()
    n = int(D * SR) + SR
    mixd = np.zeros(n, np.float32)

    def tone(t0, dur_, f, amp, kind="sine", decay=6.0):
        i0, m = int(t0 * SR), int(dur_ * SR)
        if i0 >= n or m <= 0:
            return
        m = min(m, n - i0)
        tt = np.arange(m) / SR
        mixd[i0:i0 + m] += (_osc(kind, f, tt) * np.exp(-tt * decay) * amp).astype(np.float32)

    def noise(t0, dur_, amp, decay=22.0):
        i0, m = int(t0 * SR), int(dur_ * SR)
        if i0 >= n or m <= 0:
            return
        m = min(m, n - i0)
        rng = np.random.default_rng(int(t0 * 1000) % 9999)
        s = rng.normal(0, 1, m).astype(np.float32)
        s = np.convolve(s, np.ones(3) / 3, mode="same").astype(np.float32)
        tt = np.arange(m) / SR
        mixd[i0:i0 + m] += s * np.exp(-tt * decay) * amp

    def pop(t0, amp=0.30):
        tone(t0, 0.12, 880, amp)
        tone(t0 + 0.02, 0.10, 1320, amp * 0.5)

    def beep(t0, dur_=0.42, amp=0.26):
        i0, m = int(t0 * SR), int(dur_ * SR)
        if i0 >= n or m <= 0:
            return
        m = min(m, n - i0)
        tt = np.arange(m) / SR
        s = (np.sin(2 * np.pi * 1000 * tt) + 0.28 * np.sin(2 * np.pi * 2000 * tt)).astype(np.float32)
        env = np.minimum(1, tt / 0.008) * np.minimum(1, (dur_ - tt) / 0.012)
        mixd[i0:i0 + m] += s * env * amp

    def trombone(t0, amp=0.26):
        for i, f in enumerate((392, 370, 349, 330)):
            i0, m = int((t0 + i * 0.22) * SR), int(0.30 * SR)
            if i0 >= n:
                break
            m = min(m, n - i0)
            tt = np.arange(m) / SR
            vib = 1 + 0.012 * np.sin(2 * np.pi * 5.5 * tt)
            s = np.sin(2 * np.pi * f * vib * tt) + 0.4 * np.sin(2 * np.pi * f * 2 * vib * tt)
            e = np.minimum(1, tt / 0.03) * np.exp(-tt * 3.0)
            mixd[i0:i0 + m] += (s * e * amp).astype(np.float32)

    def smash(t0, amp=0.32):
        noise(t0, 0.55, amp, decay=13)
        tone(t0, 0.20, 2400, amp * 0.4)
        tone(t0 + 0.03, 0.16, 3200, amp * 0.3)

    def ring(t0, dur_=4.4, amp=0.10):
        """পুরনো ফোনের রিংটোন — দুই সুরের লুপ।"""
        step = 0.42
        k = 0
        while k * step < dur_:
            f = 1046 if (k // 2) % 2 == 0 else 784
            i0 = int((t0 + k * step) * SR)
            m = int(0.26 * SR)
            if i0 >= n:
                break
            m = min(m, n - i0)
            tt = np.arange(m) / SR
            e = np.minimum(1, tt / 0.01) * np.minimum(1, (0.26 - tt) / 0.03)
            mixd[i0:i0 + m] += (np.sin(2 * np.pi * f * tt) * e * amp).astype(np.float32)
            k += 1

    # ---- লো-ফাই বিট
    bpm = 84.0
    step = 60.0 / bpm / 2.0
    beat = int(20.0 / step)
    end = total_dur() - 6.0
    t0 = 20.0
    k = 0
    while t0 < end:
        if k % 4 == 0:
            tone(t0, 0.30, 52, 0.15)
        if k % 4 == 2:
            noise(t0, 0.12, 0.045, decay=40)
        noise(t0, 0.05, 0.016, decay=70)
        if k % 8 == 0:
            tone(t0, 0.55, 98, 0.045, "tri")
        t0 += step
        k += 1

    # ---- টেনশন ড্রোন: ক্লু / রাউটার / ব্যাগ
    for sp in plan():
        if sp["k"] in ("clue45", "router", "laptop", "bag", "call"):
            i0, i1 = int(sp["t0"] * SR), min(n, int(sp["t1"] * SR))
            m = i1 - i0
            if m > 0:
                tt = np.arange(m) / SR
                mixd[i0:i1] += (0.042 * np.sin(2 * np.pi * 58 * tt) +
                                0.018 * np.sin(2 * np.pi * 87 * tt + 1.1)).astype(np.float32)

    # ---- কণ্ঠ
    for sp in plan():
        if not sp.get("line"):
            continue
        a, _ = apcm(sp["line"])
        i0 = int(sp["a0"] * SR)
        seg = a[:max(0, n - i0)]
        mixd[i0:i0 + len(seg)] += seg

    # ---- SFX
    P = {sp["k"]: sp for sp in plan()}
    pop(P["title"]["t0"] + 0.12)
    trombone(P["title"]["t0"] + 1.4, 0.18)
    pop(P["tabletop"]["t0"] + 0.4)
    if "screen" in P:
        pass
    for sp in plan():
        if sp["k"] == "screen":
            pop(sp["t0"] + 0.08)
    if "router" in P:
        pop(P["router"]["t0"] + P["router"]["dur"] * 0.52)
        pop(P["router"]["t0"] + P["router"]["dur"] * 0.56)
    if "clue45" in P:
        pop(P["clue45"]["t0"] + 0.05)
    if "laptop" in P:
        pop(P["laptop"]["t0"] + 0.1)
        smash(P["laptop"]["t0"] + P["laptop"]["dur"] - 0.5, 0.16)
    if "call" in P:
        pop(P["call"]["t0"] + 0.05)
        ring(P["call"]["t0"] + 0.5, P["call"]["dur"] - 0.8, 0.085)
    if "bag" in P:
        ring(P["bag"]["t0"] + 0.1, min(3.2, P["bag"]["dur"] - 0.4), 0.055)
    if "nusrat" in P:
        smash(P["nusrat"]["t0"] + 0.55, 0.34)          # কাপ ভাঙা
        trombone(P["nusrat"]["t0"] + 1.0, 0.22)
    if "endcard" in P:
        trombone(P["endcard"]["t0"] + 0.35, 0.20)

    # ---- কোরাস “চুতমারানি!” ×৪ (পার্ট ১-এর চার কণ্ঠ)
    ch = [os.path.join(CONF1, f"chorus_{c}.mp3") for c in "abcd"]
    if "router" in P:
        at = P["router"]["t0"] + P["router"]["dur"] * 0.62
        if FB:
            for i in range(4):
                beep(at + i * 0.34, 0.40, 0.24)
        elif all(os.path.exists(p) for p in ch):
            for i, p in enumerate(ch):
                raw = subprocess.run([__import__("imageio_ffmpeg").get_ffmpeg_exe(),
                                      "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR),
                                      "-f", "f32le", "-"], capture_output=True).stdout
                a2 = np.frombuffer(raw, np.float32)
                i0 = int((at + i * 0.28) * SR)
                seg = a2[:max(0, n - i0)]
                mixd[i0:i0 + len(seg)] += seg * 0.42

    # ---- নরম লিমিটার
    mixd = np.tanh(mixd * 1.12) * 0.92
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mixd, -1, 1) * 32767).astype(np.int16).tobytes())
    return out


# ============================================================ রেন্ডার
def render(out, start=0.0, end=None, audio=None):
    import imageio_ffmpeg
    end = total_dur() if end is None else end
    n0, n1 = int(start * FPS), int(end * FPS)
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    wav = audio or os.path.join(BUILD, "conf-audio2-fb.wav" if FB else "conf-audio2.wav")
    if not os.path.exists(wav):
        wav = build_audio(wav)
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-ss", f"{start:.3f}", "-t", f"{end - start:.3f}", "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", "23",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p", "-g", "48",
           "-c:a", "aac", "-b:a", "160k", "-shortest", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n0, n1):
        p.stdin.write(frame(i / FPS).tobytes())
        if i % 48 == 0:
            print(f"  frame {i}/{n1} ({i / FPS:.1f}s / {total_dur():.1f}s)", flush=True)
    p.stdin.close()
    p.wait()
    return out


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    P = plan()
    print("FB" if FB else "R", "shots:", len(P), " total:", round(total_dur(), 2), "s")
    for s in P:
        print(f"  {s['k']:9s} {s['t0']:7.2f} → {s['t1']:7.2f}  {s.get('line') or ''}")
    if "--plan" in sys.argv:
        sys.exit(0)
    if "--stills" in sys.argv:
        ts = [1.0, 4.0, 8.0, 14.0, 24.0, 30.0, 42.0, 55.0, 66.0, 80.0, 92.0,
              104.0, 118.0, 128.0, 140.0]
        for tt in ts:
            if tt >= total_dur():
                continue
            frame(tt).resize((270, 480), Image.LANCZOS).save(
                os.path.join(BUILD, f"c2-still-{int(tt * 10):04d}.png"))
        print("stills ok")
    elif "--audio" in sys.argv:
        print(build_audio(os.path.join(BUILD, "conf-audio2-fb.wav" if FB else "conf-audio2.wav")))
    elif "--seg" in sys.argv:
        seg = sys.argv[sys.argv.index("--seg") + 1]
        split = float(os.environ.get("CONF_SPLIT", total_dur() / 2))
        a, b = (0.0, split) if seg == "a" else (split, total_dur())
        tag = os.environ.get("CONF_TAG", "p2")
        print(render(os.path.join(BUILD, f"conf2-{tag}-{seg}.mp4"), a, b))
    elif "--render" in sys.argv:
        print(render(os.path.join(BUILD, "confession-part2.mp4")))
