"""confession_film3 — “কনফেশন পেজের কুত্তা” পার্ট ৩/৩ (ফাইনাল) · 1080×1920 · 24 fps

    python3 confession_film3.py --plan
    python3 confession_film3.py --stills
    python3 confession_film3.py --audio     # build/conf-audio3.wav
    CONF_SPLIT=<sec> python3 render_par3.py  # দুই ভাগে সমানতালে রেন্ডার

কণ্ঠ: voice-73 আরিফ · 74 রাফি · 75 তানিয়া · 76 নুসরাত · 77 সাদিয়া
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
import confession_film2 as F2  # noqa: E402
import conf2_art as A2  # noqa: E402
import conf3_art as A3  # noqa: E402
import conf3_lines as L  # noqa: E402
from confession import CAST  # noqa: E402

BUILD = os.path.join(HERE, "build")
CONF = os.path.join(BUILD, "conf3")
CONF1 = os.path.join(BUILD, "conf")
W, H, FPS = sk.W, sk.H, sk.FPS
INK = (244, 240, 232)
RED = (232, 74, 64)
AMBER = (242, 163, 60)
XS = CF.XS

LINE_TEXT = {k: v["text"] for k, v in L.LINES.items()}
WHO = {k: v["who"] for k, v in L.LINES.items()}
_suffix = os.environ.get("CONF_SUFFIX", "")
assert not _suffix

SR = 44100


# ============================================================ অডিও-সহায়ক
def apcm(key, sr=SR):
    path = os.path.join(CONF, key + ".mp3")
    if not os.path.exists(path):
        return np.zeros(int(sr * 3.0), np.float32), 3.0
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    raw = subprocess.run([ff, "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr),
                          "-f", "f32le", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    return a, len(a) / sr


_ENV = {}


def env(key):
    if key not in _ENV:
        path = os.path.join(CONF, key + ".mp3")
        if os.path.exists(path):
            e = sk.envelope(path, fps=FPS)
            _ENV[key] = np.clip(e / max(1e-6, np.percentile(e, 92)), 0, 1)
        else:
            _ENV[key] = np.zeros(8, np.float32)
    return _ENV[key]


def mouth(key, local_t):
    e = env(key)
    k = int(local_t * FPS)
    return min(1.0, (float(e[k]) if 0 <= k < len(e) else 0.0) * 1.45)


# ============================================================ টাইমলাইন
SPECS = [
    dict(k="title", dur=2.6),
    dict(k="two_phones", line="n3_hook", lead=0.55, tail=0.85),
    dict(k="chorus", dur=1.5),
    dict(k="voiceapp", line="n3_app", lead=0.40, tail=0.50),
    dict(k="voiceapp", line="sadia_hello", lead=0.30, tail=0.85, sadia=True),
    dict(k="line", who="arif", line="a3_line1", lead=0.20, tail=0.50),
    dict(k="line", who="rafi", line="r3_line1", lead=0.18, tail=0.45),
    dict(k="line", who="tanya", line="t3_line1", lead=0.18, tail=0.50),
    dict(k="roof", line="n3_flash", lead=0.80, tail=0.60),
    dict(k="line", who="nusrat", line="nus_truth", lead=0.45, tail=0.50),
    dict(k="clues", line="n3_clues", lead=0.30, tail=0.35),
    dict(k="line", who="arif", line="a3_knew", lead=0.50, tail=0.45),
    dict(k="line", who="nusrat", line="nus_why", lead=0.25, tail=0.40),
    dict(k="line", who="arif", line="a3_love", lead=0.20, tail=0.60),
    dict(k="postcard", line="t3_wak", lead=0.18, tail=3.00),
    dict(k="run", line="r3_run", lead=0.15, tail=0.70),
    dict(k="endcard", dur=3.4),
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


# ============================================================ ছবি
_ART = {}


def _cached(key, fn):
    if key not in _ART:
        _ART[key] = fn()
    return _ART[key]


def _push(im, u, z0=1.0, z1=1.08):
    return F2._push(im, u, z0, z1)


def _grain(im, t, seed=0, amount=3.2):
    return sk.grain(im.convert("RGB"), seed=int(t * 24) + seed, amount=amount).convert("RGBA")


def title3_img():
    im = Image.new("RGBA", (W, H), (7, 8, 11, 255))
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(9 + 12 * (1 - u)), int(10 + 10 * (1 - u)),
                                       int(15 + 16 * (1 - u)), 255))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([-250, 460, 1250, 1760], fill=(150, 60, 50), alpha=255) \
        if False else ImageDraw.Draw(gl).ellipse([-250, 460, 1250, 1760],
                                                 fill=(150, 60, 50, 56))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(180)))
    im = F2.badge18(im)
    y = 560
    for ln, col, sz in (("কনফেশন পেজের", (246, 240, 232), 80),
                        ("কুত্তা", RED, 126),
                        ("ফাইনাল · পার্ট ৩", AMBER, 66)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.16)
    sub = sk.B().image("সাদিয়া আসলে কে — আজই জানা যাবে", 30, (172, 182, 200, 255))
    im.alpha_composite(sub, ((W - sub.width) // 2, y + 40))
    warn = sk.B().image("গালি আছে · বন্ধুদের ফাজলামি, কারও প্রতি ঘৃণা নয়", 25,
                        (148, 158, 176, 255))
    im.alpha_composite(warn, ((W - warn.width) // 2, H - 250))
    return im


def endcard3_img():
    im = Image.new("RGBA", (W, H), (6, 6, 8, 255))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([-200, 800, 1280, 2000], fill=(150, 60, 50, 46))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(200)))
    y = 700
    for ln, col, sz in ((L.END_TEXT[0], (246, 240, 232), 84),
                        (L.END_TEXT[1], RED, 96)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.55)
    tag = sk.B().image("পার্ট ৩/৩ · ধন্যবাদ", 32, (150, 160, 178, 255))
    im.alpha_composite(tag, ((W - tag.width) // 2, H - 320))
    return im


def roof_frame(t, u, arif_x=372, nusrat_x=None, zoom=1.06):
    """রাতের ছাদে কেউ একা, পেছনে নীরব কেউ।"""
    base = _cached("roof", A3.roof_night).copy()
    ground = 1830
    figs = []
    for key, x, extra in ((("arif", arif_x, dict(lean=0.7, head=0.04, mouth=0.0)),)
                          if True else ()):
        pass
    specs = [("arif", arif_x, dict(lean=1.6, head=0.10, mood=-0.35))]
    if nusrat_x is not None:
        specs.append(("nusrat", nusrat_x, dict(lean=-0.5, head=-0.05, mood=0.05,
                                               turn=-0.25)))
    for key, x, extra in specs:
        p = dict(sk.STAND, x=x, turn=0.0)
        p = sk.add(p, dict(bob=-1.2 * math.sin(2 * math.pi * 0.22 * t),
                           lean=extra.get("lean", 0.0) + 0.5 * math.sin(2 * math.pi * 0.18 * t),
                           head=extra.get("head", 0.0)))
        p.update({k: v for k, v in extra.items() if k not in ("lean", "head")})
        figs.append(sk.fig_at(p, CAST[key], ground=ground, scale=1.95))
    im = sk.compose([(base, 0.0)], figs=figs, cam=dict(zoom=zoom))
    im = sk.grade(im.convert("RGB"), cold=0.55, contrast=1.08, sat=0.92)
    im = sk.vignette(im, 0.44)
    return _grain(im, t, 21, 3.4)


def meme_clue(im, n, u):
    """মিম-স্টাইল: লাল গোল + উপরে ক্লু কার্ড।"""
    body = {
        1: "রাত ২:৪৭ — দুজন অ্যাক্টিভ। রাফি কোরিয়ান ড্রামা দেখছিল, অন্যজন পোস্ট করছিল।",
        2: "“বাাল” — তিন মাসে নুসরাত আরিফের বানান-ভুলও শিখে ফেলেছে।",
        3: "বিশ্বাস পরীক্ষার নামে সাদিয়া আরিফের পাসওয়ার্ড নিয়েছিল।",
    }[n]
    lines = CF.wrap_lines(body, 36, W - 210)
    h = 270 + len(lines) * int(36 * 1.34)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([56, 150, W - 56, h], 22, fill=(10, 12, 18, 240),
                        outline=RED + (255,), width=5)
    kl = sk.B().image("ক্লু " + "১২৩"[n - 1], 58, RED + (255,))
    lay.alpha_composite(kl, (96, 176))
    CF.text_block(lay, body, 36, (96, 266), W - 210, (238, 232, 224))
    im = Image.alpha_composite(im.convert("RGBA"), lay)
    return A3.meme_circle(im, 540, 980, 300, f"ক্লু {['১', '২', '৩'][n - 1]}", u)


def run_frame(t, u, local, dur):
    """রাফি দৌড়াচ্ছে — সামনের প্লেনে, বাঁ দিক থেকে ডান দিকে; শেষে ফ্রিজ ফ্রেম।"""
    freeze = local > dur - 0.95
    tf = dur - 0.95 if freeze else local
    prog = min(1.0, tf / max(0.4, dur - 0.95))
    x = 300 + 575 * prog

    # পেছনের তিনজন আঁটকে বসে আছে
    xs = {"arif": 236, "nusrat": 470, "tanya": 704}
    faces = {"arif": dict(brow=0.5, mouth=0.45, mood=-0.25),
             "nusrat": dict(mood=0.55, mouth=0.25),
             "tanya": dict(mouth=0.85, brow=-0.55, mood=-0.35)}
    base = CF.fig_frame(t, xs=xs, scale=1.96, cam=dict(zoom=1.0), faces=faces)

    # সামনে রাফি — বড় স্কেল, হাঁটু ভাঁজ করা দৌড়ের ভঙ্গি
    _, _, ground = CF.canteen()
    p = dict(sk.STAND, x=x, turn=0.42)
    p = sk.add(p, dict(lean=3.2 + 0.6 * math.sin(2 * math.pi * 3.4 * tf),
                       bob=-2.4 * abs(math.sin(2 * math.pi * 3.4 * tf)),
                       head=-0.06))
    p.update(dict(mouth=0.55 if not freeze else 0.3, brow=0.85,
                  rl_u=26, ll_u=18))
    fig = sk.fig_at(p, CAST["rafi"], ground=ground, scale=2.42)
    base = base.convert("RGBA")
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse([x - 130, ground - 26, x + 130, ground + 24],
                                   fill=(0, 0, 0, 110))
    base = Image.alpha_composite(base, shadow.filter(ImageFilter.GaussianBlur(14)))
    base = Image.alpha_composite(base, fig[0])

    base = sk.grade(base.convert("RGB"), cold=-0.06, contrast=1.10, sat=1.04)
    base = sk.vignette(base, 0.34)
    im = _grain(base, t, 24, 3.4)
    if not freeze:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for i in range(7):
            yy = 900 + i * 30
            d.line([(x - 250 - i * 16, yy), (x - 90 - i * 8, yy)],
                   fill=(255, 244, 226, 64), width=5)
        im = Image.alpha_composite(im, lay)
    else:
        cap = sk.B().image("ফ্রিজ ফ্রেম · রাফির পালায়ন", 34, (255, 240, 230, 255))
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rectangle([0, 130, W, 230], fill=(10, 10, 12, 214))
        lay.alpha_composite(cap, ((W - cap.width) // 2, 152))
        im = Image.alpha_composite(im, lay)
    return im


# ============================================================ ফ্রেম
def frame(t):
    P = plan()
    shot = next((s for s in P if s["t0"] <= t < s["t1"]), P[-1])
    local = t - shot["t0"]
    u = min(1.0, local / max(0.2, shot["dur"]))
    kind = shot["k"]

    if kind == "title":
        im = _push(title3_img(), min(1.0, local / 0.6), 1.05, 1.0)
        im = _grain(im, t, 2, 3.2)

    elif kind == "two_phones":
        im = _push(_cached("phones", A3.two_phones), u, 1.0, 1.07)
        im = sk.vignette(im.convert("RGB"), 0.40)
        im = F2.clock_card(im.convert("RGBA"), "সকাল ৯:৩৫", "দুটো ফোন, একসঙ্গে")
        im = _grain(im, t, 3, 3.0)

    elif kind == "chorus":
        base = CF.fig_frame(t, scale=1.98, cam=dict(zoom=1.10 + 0.05 * u),
                            faces={k: dict(brow=-0.7, mouth=0.55, mood=-0.3) for k in CAST})
        base = sk.grade(base.convert("RGB"), cold=-0.05, contrast=1.10, sat=1.04)
        base = sk.vignette(base, 0.36)
        im = _grain(base, t, 4, 3.4)
        if local < 0.12:
            im = Image.alpha_composite(im, Image.new("RGBA", (W, H),
                                                     (255, 250, 240, int(210 * (1 - local / 0.12)))))
        im = F2.caption(im, "চুতমারানি!", 470, 44)

    elif kind == "voiceapp":
        base = _cached("voiceapp", A3.voiceapp)
        sadia = shot.get("sadia")
        z = 1.30 if sadia else 1.0 + 0.05 * u
        cy = 700 if sadia else 1080
        sc = z
        w2, h2 = int(W * sc), int(H * sc)
        big = base.resize((w2, h2), Image.LANCZOS)
        x0 = int(max(0, min(w2 - W, 540 * sc - W / 2)))
        y0 = int(max(0, min(h2 - H, cy * sc - H / 2)))
        im = big.crop((x0, y0, x0 + W, y0 + H))
        if sadia:
            fl = 0.5 + 0.5 * math.sin(2 * math.pi * 1.1 * local)
            lay = Image.new("RGBA", (W, H), (200, 70, 130, int(16 + 22 * fl)))
            im = Image.alpha_composite(im.convert("RGBA"), lay)
        im = sk.vignette(im.convert("RGB"), 0.42)
        im = _grain(im, t, 5, 2.8)

    elif kind == "line":
        who = shot["who"]
        m = mouth(shot["line"], local - shot["lead"])
        faces = {who: dict(mouth=m, nod=0.3 * m,
                           brow=-0.5 if who in ("tanya", "rafi") else -0.1,
                           mood=-0.2 if who in ("arif", "rafi") else 0.15)}
        mate = {"arif": "nusrat", "nusrat": "arif", "rafi": "tanya", "tanya": "rafi"}[who]
        xs = {who: 520, mate: 1006}
        faces[mate] = dict(turn=-0.4, brow=0.35 if who == "rafi" else -0.1, mood=0.2)
        base = CF.fig_frame(t, xs=xs, scale=2.16, cam=dict(zoom=1.12), faces=faces)
        base = sk.grade(base.convert("RGB"), cold=-0.09, contrast=1.08, sat=1.03)
        base = sk.vignette(base, 0.33)
        im = _grain(base, t, 6, 3.2)

    elif kind == "roof":
        late = min(1.0, max(0.0, (local - shot["dur"] * 0.45) / 2.0))
        im = roof_frame(t, u, arif_x=372 + 8 * u,
                        nusrat_x=820 if late > 0 else None,
                        zoom=1.05 + 0.05 * u)
        # স্মৃতির অনুভূতি: সামান্য ডেস্যাচুরেশন + নরম আলো
        im = Image.alpha_composite(im, Image.new("RGBA", (W, H), (206, 186, 156, 18)))

    elif kind == "clues":
        base = CF.fig_frame(t, scale=1.80, cam=dict(zoom=1.03 + 0.04 * u))
        base = sk.grade(base.convert("RGB"), cold=-0.06, contrast=1.10, sat=1.02)
        base = sk.vignette(base, 0.34)
        txt = LINE_TEXT["n3_clues"]
        c2 = txt.index("ক্লু দুই") / len(txt)
        c3 = txt.index("ক্লু তিন") / len(txt)
        frac = local / max(0.2, shot["alen"] + 0.2)
        n = 1 if frac < c2 else (2 if frac < c3 else 3)
        im = meme_clue(base, n, min(1.0, (local / max(0.2, shot["dur"])) * 3))
        im = _grain(im, t, 7, 3.4)

    elif kind == "postcard":
        # প্রথমে তানিয়ার «ওয়াক থু!», তারপর মামার বিল-পোস্ট
        if local < shot["lead"] + shot["alen"] + 0.7:
            m = mouth(shot["line"], local - shot["lead"])
            xs = {"tanya": 520, "rafi": 1004}
            faces = {"tanya": dict(mouth=m, brow=-0.5, mood=-0.4, nod=0.4 * m),
                     "rafi": dict(turn=-0.3, brow=0.7, mouth=0.4)}
            base = CF.fig_frame(t, xs=xs, scale=2.14, cam=dict(zoom=1.10), faces=faces)
            base = sk.grade(base.convert("RGB"), cold=-0.08, contrast=1.08, sat=1.03)
            base = sk.vignette(base, 0.33)
            im = _grain(base, t, 8, 3.2)
        else:
            vu = min(1.0, max(0.0, (local - shot["lead"] - shot["alen"] - 0.7) / 0.5))
            im = _push(_cached("post", A3.post_card), vu, 1.02, 1.10)
            im = sk.vignette(im.convert("RGB"), 0.44)
            im = _grain(im, t, 9, 2.8)

    elif kind == "run":
        im = run_frame(t, u, local, shot["dur"])

    else:   # endcard
        im = endcard3_img()
        im = _grain(im, t, 10, 3.0)

    s = subs_for(shot, t)
    if s and kind not in ("title", "endcard", "chorus"):
        txt, col, lab, a = s
        im = CF.subtitle(im, txt, col, lab, a)
    return im.convert("RGB")


def subs_for(shot, t):
    key = shot.get("line")
    if not key:
        return None
    if t < shot["a0"] - 0.15 or t > shot["a0"] + shot["alen"] + 0.4:
        return None
    text = LINE_TEXT[key]
    parts = [p.strip() for p in re.split(r"[।!]", text) if p.strip()]
    if not parts:
        return None
    total = sum(len(p) + 1 for p in parts)
    t0, span = shot["a0"], shot["alen"] + 0.3
    acc = 0.0
    for p in parts:
        d = (len(p) + 1) / total * span
        if t0 + acc <= t <= t0 + acc + d:
            a = CF.sub_alpha(t, t0 + acc, t0 + acc + d, 0.16)
            who = WHO[key]
            if who == "sadia":
                col = (232, 74, 128)
            elif who == "arif":
                col = RED
            else:
                col = tuple(CAST[who]["col"])
            return (p + "।", col, L.LABEL[who], a)
        acc += d
    return None


# ============================================================ অডিও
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
        s = {"sine": np.sin(2 * np.pi * f * tt),
             "tri": 2 * np.abs(2 * ((tt * f) % 1.0) - 1) - 1}.get(kind,
                                                                 np.sign(np.sin(2 * np.pi * f * tt)))
        mixd[i0:i0 + m] += (s * np.exp(-tt * decay) * amp).astype(np.float32)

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

    def piano(t0, amp=0.20, f=523.25):
        """স্বীকারোক্তির সিনে একটা পিয়ানো নোট।"""
        i0, m = int(t0 * SR), int(1.6 * SR)
        m = min(m, n - i0)
        if m <= 0:
            return
        tt = np.arange(m) / SR
        s = (np.sin(2 * np.pi * f * tt) * 0.7 + np.sin(2 * np.pi * f * 2 * tt) * 0.2 +
             np.sin(2 * np.pi * f * 3 * tt) * 0.08)
        mixd[i0:i0 + m] += (s * np.exp(-tt * 2.2) * amp).astype(np.float32)

    def stab(t0, amp=0.14):
        """স্টিং: ফ্ল্যাশব্যাকে শব্দ কেটে যাওয়ার অনুভূতি।"""
        noise(t0, 0.30, amp, decay=18)

    P = {sp["k"]: sp for sp in plan()}
    L2S = {sp["line"]: sp for sp in plan() if sp.get("line")}

    # ---- লো-ফাই বিট (৮৪ BPM), ক্লু ও ফ্ল্যাশব্যাকে নরম
    step = 60.0 / 84.0 / 2.0
    t0, k = 2.6, 0
    while t0 < P["postcard"]["t0"]:
        quiet = (P["roof"]["t0"] <= t0 <= P["roof"]["t1"]) or \
                (P["clues"]["t0"] <= t0 <= P["clues"]["t1"])
        g = 0.35 if quiet else 1.0
        if k % 4 == 0:
            tone(t0, 0.30, 52, 0.14 * g)
        if k % 4 == 2:
            noise(t0, 0.12, 0.045 * g, decay=40)
        noise(t0, 0.05, 0.016 * g, decay=70)
        t0 += step
        k += 1
    # শেষ গ্যাগে বিট ফিরে আসে
    t0 = P["run"]["t0"] - 0.6
    k = 0
    while t0 < P["endcard"]["t0"]:
        if k % 4 == 0:
            tone(t0, 0.30, 52, 0.15)
        if k % 4 == 2:
            noise(t0, 0.12, 0.05, decay=40)
        noise(t0, 0.05, 0.018, decay=70)
        t0 += step
        k += 1

    # ---- কণ্ঠ
    for sp in plan():
        if not sp.get("line"):
            continue
        a, _ = apcm(sp["line"])
        i0 = int(sp["a0"] * SR)
        seg = a[:max(0, n - i0)]
        mixd[i0:i0 + len(seg)] += seg

    # ---- SFX
    pop(P["two_phones"]["t0"] + 0.45)
    pop(P["chorus"]["t0"] + 0.02)
    if P["chorus"].get("dur", 0) > 1.0:
        pass
    pop(P["voiceapp"]["t0"] + 0.10)
    pop(P["voiceapp"]["t0"] + P["voiceapp"]["dur"] * 0.62)
    stab(P["roof"]["t0"] + 0.1, 0.10)
    piano(P["roof"]["t0"] + P["roof"]["dur"] * 0.42, 0.16)
    piano(P["roof"]["t0"] + P["roof"]["dur"] * 0.74, 0.12, 466.16)
    pop(P["clues"]["t0"] + 0.05)
    for i in (1, 2):
        pop(P["clues"]["t0"] + P["clues"]["alen"] * (0.36 * i))
    # «আমি জানতাম» — সব শব্দ কেটে, শুধু নীরবতা
    for sp in plan():
        if sp["k"] == "line" and sp.get("line") == "a3_knew":
            i0, i1 = int(sp["t0"] * SR), min(n, int((sp["t0"] + sp["lead"] + 1.6) * SR))
            if i1 > i0:
                mixd[i0:i1] *= np.linspace(0.0, 1.0, i1 - i0).astype(np.float32)
    piano(L2S["a3_knew"]["t0"] + L2S["a3_knew"]["lead"] + 1.7, 0.10, 392.0)
    piano(L2S["a3_love"]["t0"] + L2S["a3_love"]["lead"] + 1.2, 0.13, 523.25)
    trombone(L2S["a3_love"]["t0"] + L2S["a3_love"]["dur"] - 1.2, 0.10)
    pop(P["postcard"]["t0"] + P["postcard"]["lead"] + P["postcard"]["alen"] + 0.55)
    noise(P["run"]["t0"] + 0.05, 0.7, 0.05, decay=8)
    pop(P["run"]["t0"] + 0.02)
    trombone(P["endcard"]["t0"] + 0.25, 0.22)

    # ---- কোরাস “চুতমারানি!” ×৪
    ch = [os.path.join(CONF1, f"chorus_{c}.mp3") for c in "abcd"]
    if all(os.path.exists(p) for p in ch):
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        at = P["chorus"]["t0"] + 0.06
        for i, p in enumerate(ch):
            raw = subprocess.run([ff, "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR),
                                  "-f", "f32le", "-"], capture_output=True).stdout
            a2 = np.frombuffer(raw, np.float32)
            i0 = int((at + i * 0.26) * SR)
            seg = a2[:max(0, n - i0)]
            mixd[i0:i0 + len(seg)] += seg * 0.40

    mixd = np.tanh(mixd * 1.12) * 0.92
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mixd, -1, 1) * 32767).astype(np.int16).tobytes())
    return out


# ============================================================ রেন্ডার
def render(out, start=0.0, end=None):
    import imageio_ffmpeg
    end = total_dur() if end is None else end
    n0, n1 = int(start * FPS), int(end * FPS)
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    wav = os.path.join(BUILD, "conf-audio3.wav")
    if not os.path.exists(wav):
        build_audio(wav)
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-ss", f"{start:.3f}", "-t", f"{end - start:.3f}", "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", "23",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p", "-g", "48",
           "-c:a", "aac", "-b:a", "160k", "-shortest", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n0, n1):
        p.stdin.write(frame(i / FPS).tobytes())
        if i % 96 == 0:
            print(f"  frame {i}/{n1} ({i / FPS:.1f}s / {total_dur():.1f}s)", flush=True)
    p.stdin.close()
    p.wait()
    return out


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    P = plan()
    print("shots:", len(P), " total:", round(total_dur(), 2), "s")
    for s in P:
        print(f"  {s['k']:10s} {s['t0']:7.2f} → {s['t1']:7.2f}  {s.get('line') or ''}")
    if "--plan" in sys.argv:
        sys.exit(0)
    if "--stills" in sys.argv:
        for tt in (1.5, 5.0, 9.0, 14.0, 18.0, 22.0, 27.0, 33.0, 45.0, 58.0,
                   72.0, 84.0, 96.0, 108.0, 116.0):
            if tt >= total_dur():
                continue
            frame(tt).resize((270, 480), Image.LANCZOS).save(
                os.path.join(BUILD, f"c3-still-{int(tt * 10):04d}.png"))
        print("stills ok")
    elif "--audio" in sys.argv:
        print(build_audio(os.path.join(BUILD, "conf-audio3.wav")))
    elif "--render" in sys.argv:
        print(render(os.path.join(BUILD, "confession-part3.mp4")))
