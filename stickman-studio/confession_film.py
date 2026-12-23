"""confession_film — “কনফেশন পেজের কুত্তা” পার্ট ১/৩ · ~২ মিনিট · 1080×1920 · 24 fps

    python3 confession_film.py --stills   # কয়েকটা কী-ফ্রেম (লুক চেক)
    python3 confession_film.py --audio    # build/conf-audio.wav
    python3 confession_film.py            # build/confession-part1.mp4

কণ্ঠ: voice-73 আরিফ · 74 রাফি · 75 তানিয়া · 76 নুসরাত (build/conf/*.mp3)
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
import confession as C  # noqa: E402

BUILD = os.path.join(HERE, "build")
CONF = os.path.join(BUILD, "conf")
# FB/বিপ ভার্সন: গালির লাইনগুলো `*_fb.wav` (ভাঙা-বলা + ১ kHz বিপ), সাবটাইটেলে •••
FB = os.environ.get("CONF_FB") == "1"
W, H, FPS = sk.W, sk.H, sk.FPS
GROUND = 1900
XS = {"arif": 196, "rafi": 428, "tanya": 660, "nusrat": 892}
CAST = C.CAST
INK = (244, 240, 232)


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


def apcm(key, sr=44100):
    """কণ্ঠ → float32 মনো (না থাকলে চুপ)।"""
    path = os.path.join(CONF, key + ".mp3")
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


# ============================================================ টাইমলাইন
SPECS = [
    dict(k="phone", line="n_hook", view="hook", lead=0.5, tail=1.2),
    dict(k="title", dur=3.0),
    dict(k="wide", line="n_intro1", lead=0.3, tail=0.5),
    dict(k="card", who="rafi", line="n_intro_rafi", lead=0.22, tail=0.45),
    dict(k="card", who="tanya", line="n_intro_tania", lead=0.22, tail=0.45),
    dict(k="card", who="nusrat", line="n_intro_nusrat", lead=0.22, tail=0.45),
    dict(k="card", who="arif", line="n_intro_self", lead=0.22, tail=0.5),
    dict(k="wide", line="n_sus1", lead=0.25, tail=0.4),
    dict(k="line", who="tanya", line="t_line1", lead=0.15, tail=0.5),
    dict(k="line", who="rafi", line="r_line1", lead=0.15, tail=0.7),
    dict(k="line", who="nusrat", line="n_line1", lead=0.3, tail=1.6),
    dict(k="wide", line="n_sus45", lead=0.3, tail=0.5),
    dict(k="chorus", dur=2.6),
    dict(k="clue", n=1, line="n_clue1", lead=0.3, tail=0.7),
    dict(k="clue", n=2, line="n_clue2", lead=0.25, tail=0.5),
    dict(k="clue", n=3, line="n_clue3", lead=0.25, tail=0.6),
    dict(k="phones", dur=2.6),
    dict(k="reveal", line="n_cliff2", lead=0.35, tail=1.2),
    dict(k="endcard", dur=4.0),
]

SUBS = {
    "n_hook": "ন্যারেটর",
    "n_intro1": "ন্যারেটর", "n_intro_rafi": "ন্যারেটর", "n_intro_tania": "ন্যারেটর",
    "n_intro_nusrat": "ন্যারেটর", "n_intro_self": "ন্যারেটর",
    "n_sus1": "ন্যারেটর", "t_line1": "তানিয়া", "r_line1": "রাফি",
    "n_line1": "নুসরাত", "n_sus45": "ন্যারেটর",
    "n_clue1": "ন্যারেটর", "n_clue2": "ন্যারেটর", "n_clue3": "ন্যারেটর",
    "n_cliff2": "ন্যারেটর",
}

LINE_TEXT = {
    "n_hook": "আজ সকালে আমাদের কনফেশন পেজে একটা পোস্ট এসেছে। লেখা আছে, আমি আমার বন্ধুর "
              "গার্লফ্রেন্ডের সঙ্গে তিন মাস ধরে প্রেম করছি। বন্ধু জানে না। সে এখন আমার "
              "পাশেই বসে। আর আমি আমার গ্রুপের একমাত্র ছেলে, যার গার্লফ্রেন্ড আছে।",
    "n_intro1": "আমি আরিফ। আমরা চারজন তিন বছর ধরে এই টেবিলে বসে ক্লাস ফাঁকি দিচ্ছি।",
    "n_intro_rafi": "রাফি। যে সারাদিন বলে, ভাই আমি লয়াল। অথচ সিঙ্গারা ভাগ করতে গেলেও চুরি করে।",
    "n_intro_tania": "তানিয়া। যার মুখ ড্রেনের চেয়েও নোংরা, আর হৃদয় সোনার চেয়েও খাঁটি। "
                     "অবশ্য এটা সে নিজেই বলে।",
    "n_intro_nusrat": "নুসরাত। চুপচাপ, ঠান্ডা মাথার। যে সবার সিক্রেট জানে, কিন্তু নিজেরটা "
                      "কাউকে জানতে দেয় না।",
    "n_intro_self": "আর আমি। আমার গার্লফ্রেন্ড আছে, কিন্তু সে অন্য ডিপার্টমেন্টের। আমি নাকি "
                    "তাকে নিয়ে বেশি বড়াই করি।",
    "n_sus1": "পোস্ট পড়ে সবাই চুপ। প্রথম মুখ খুলল তানিয়া।",
    "t_line1": "এই শালার পোলা কে রে? আমি জানতাম আমাদের মধ্যেই কোনো গান্ডু আছে!",
    "r_line1": "আমাকে কেন দেখছিস, বালের মেয়ে? আমি তো ছেলেদের মধ্যে সবচেয়ে সৎ!",
    "n_line1": "সৎ লোক রাত তিনটায় অনলাইনে থাকে না।",
    "n_sus45": "রাফি থেমে গেল। আমি মনে মনে ভাবলাম, রাতে ঘুম না এলে আমিও তো অনলাইনে থাকি। "
               "আমিও কি সন্দেহের তালিকায়? তারপর চারজন একসঙ্গে বললাম, খুঁজে বের করব।",
    "n_clue1": "ক্লু এক। পোস্ট এসেছে রাত ২টা ৪৭-এ। ঠিক তখন আমাদের গ্রুপ চ্যাটে মাত্র দুজন "
               "অ্যাক্টিভ ছিল।",
    "n_clue2": "ক্লু দুই। পোস্টে বাল শব্দটা লেখা আছে বাাল, মাঝখানে বাড়তি একটা আ-কার। "
               "আর এই ভুল আমাদের গ্রুপে শুধু একজন করে।",
    "n_clue3": "ক্লু তিন। পোস্টের শেষ লাইন, ক্যান্টিনের তিন নম্বর টেবিলের শালারা, তোমরা কিছুই "
               "বোঝো না। মানে পোস্টকারী আমাদের টেবিল চেনে।",
    "n_cliff2": "হঠাৎ চারটা ফোন একসঙ্গে বাজল। পেজে নতুন পোস্ট। পার্ট টু। আরিফ, তোর "
                "গার্লফ্রেন্ড আমার সঙ্গে প্রেম করছে না। কিন্তু যার সঙ্গে করছে, সে তোর "
                "টেবিলেই বসে আছে। আর সে এখন তোর দিকে তাকিয়ে হাসছে। আর আমি তখন প্রথমবার "
                "জানলাম, আমার গার্লফ্রেন্ডের আসল নামটা এই টেবিলের কেউ একজন বহুদিন ধরে জানে।",
}

LINE_TEXT_FB = {
    "t_line1": "এই ••• কে রে? আমি জানতাম আমাদের মধ্যেই কোনো ••• আছে!",
    "r_line1": "আমাকে কেন দেখছিস, •••? আমি তো ছেলেদের মধ্যে সবচেয়ে সৎ!",
    "n_clue3": "ক্লু তিন। পোস্টের শেষ লাইন, ক্যান্টিনের তিন নম্বর টেবিলের •••, "
               "তোমরা কিছুই বোঝো না। মানে পোস্টকারী আমাদের টেবিল চেনে।",
}

_PLAN = None


def plan():
    """প্রতিটি শটের t0/t1 ও অডিও-স্টার্ট।"""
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
            s["apts"] = sp["lead"] + d
        else:
            s["dur"] = sp["dur"]
        s["t0"] = t
        s["t1"] = t + s["dur"]
        t += s["dur"]
        out.append(s)
    _PLAN = out
    return out


def total_dur():
    return plan()[-1]["t1"]


# ============================================================ প্লেট
_PLATE = {}


def canteen():
    """ক্যান্টিন প্লেট: 2D সিনেমাটিক ইলাস্ট্রেটেড ব্যাকগ্রাউন্ড (canteen_ai)।"""
    if "c" not in _PLATE:
        try:
            import canteen_ai
            _PLATE["c"] = canteen_ai.canteen_ai(0.0)
        except Exception as exc:      # প্লেট না পেলে পুরনো প্রোসিডিউরাল প্লেট
            print("canteen_ai unavailable:", exc)
            _PLATE["c"] = art.canteen_day(0.0)
    return _PLATE["c"]


def wrap_lines(text, size, maxw):
    words = text.split()
    lines, cur = [], ""
    for w_ in words:
        trial = (cur + " " + w_).strip()
        if sk.B().image(trial, size, (255, 255, 255, 255)).width <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def text_block(base, text, size, xy, maxw, col=INK, lead=1.34, shadow=True):
    d = ImageDraw.Draw(base)
    y = xy[1]
    for ln in wrap_lines(text, size, maxw):
        img = sk.B().image(ln, size, tuple(col) + (255,))
        if shadow:
            sh = sk.B().image(ln, size, (0, 0, 0, 170))
            base.alpha_composite(sh, (int(xy[0]) + 2, int(y) + 3))
        base.alpha_composite(img, (int(xy[0]), int(y)))
        y += int(size * lead)
    return y


# ------------------------------------------------------------ ফোন / ফেসবুক
def phone_img(state="hook"):
    im = Image.new("RGBA", (W, H), (10, 11, 14, 255))
    d = ImageDraw.Draw(im)
    # হাতের সিলুয়েট
    d.ellipse([-160, 1500, 560, 2120], fill=(34, 28, 24, 255))
    d.rounded_rectangle([300, 1560, 760, 2100], 150, fill=(34, 28, 24, 255))
    # ফোন-বডি
    d.rounded_rectangle([76, 108, 1004, 1836], 58, fill=(18, 20, 24, 255),
                        outline=(72, 78, 90, 255), width=4)
    d.rounded_rectangle([96, 140, 984, 1804], 40, fill=(13, 16, 22, 255))
    # স্ট্যাটাস বার
    d.text((140, 168), "8:47", fill=(226, 230, 238))
    d.text((860, 168), "▮▮▮", fill=(226, 230, 238))
    # অ্যাপ বার
    d.rectangle([96, 214, 984, 330], fill=(24, 32, 46, 255))
    d.ellipse([126, 244, 190, 308], fill=(214, 62, 54, 255))
    txt = sk.B().image("DU Confession", 34, (238, 240, 246, 255))
    im.alpha_composite(txt, (206, 254))
    sub = sk.B().image("পাবলিক গ্রুপ · ১৮.৪K মেম্বার", 22, (150, 162, 180, 255))
    im.alpha_composite(sub, (208, 296))
    # পোস্ট কার্ড
    d.rounded_rectangle([116, 360, 964, 1560], 22, fill=(19, 23, 31, 255),
                        outline=(44, 52, 66, 255), width=2)
    d.ellipse([142, 392, 208, 458], fill=(60, 70, 88, 255))
    nm = sk.B().image("Anonymous Student", 28, (232, 236, 244, 255))
    im.alpha_composite(nm, (224, 398))
    tm = sk.B().image("২ ঘণ্টা আগে", 21, (146, 158, 176, 255))
    im.alpha_composite(tm, (224, 432))
    # লাল বক্স — কনফেশন
    y = 522
    for ln in wrap_lines("“আমি আমার বন্ধুর গার্লফ্রেন্ডের সঙ্গে তিন মাস ধরে প্রেম করছি। "
                         "বন্ধু জানে না। সে এখন আমার পাশেই বসে।”", 42, 730)[:7]:
        img = sk.B().image(ln, 42, (250, 226, 222, 255))
        im.alpha_composite(img, (166, y))
        y += 62
    d.rounded_rectangle([136, 486, 944, y + 22], 14, fill=None,
                        outline=(198, 48, 42, 255), width=5)
    # রিঅ্যাকশন
    d.line([(136, y + 40), (944, y + 40)], fill=(44, 52, 66, 255), width=2)
    rt = sk.B().image("১.২K Reactions    ৩৪ Comments", 30, (206, 212, 224, 255))
    im.alpha_composite(rt, (150, y + 66))
    for i, lab in enumerate(("Like", "Comment", "Share")):
        im.alpha_composite(sk.B().image(lab, 24, (150, 162, 180, 255)), (150 + i * 250, y + 126))
    d.line([(136, y + 176), (944, y + 176)], fill=(44, 52, 66, 255), width=2)
    # কমেন্ট
    ct = sk.B().image("রাফি: ভাই এই পোস্টটা কে দিল?", 26, (200, 208, 222, 255))
    im.alpha_composite(ct, (150, y + 200))
    ct2 = sk.B().image("তানিয়া: যে দিয়েছে, তার গার্লফ্রেন্ড নাই।", 26, (200, 208, 222, 255))
    im.alpha_composite(ct2, (150, y + 248))
    # নিচের ন্যাভ
    d.rectangle([96, 1680, 984, 1804], fill=(20, 26, 36, 255))
    for i, lab in enumerate(("Home", "Watch", "Groups", "Alerts")):
        lx = 170 + i * 220
        d.rounded_rectangle([lx - 26, 1716, lx + 26, 1762], 12,
                            fill=(84, 120, 180) if i == 2 else (44, 52, 66))
    # গ্লাস রিফ্লেকশন
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).polygon([(96, 140), (500, 140), (200, 1200), (96, 1200)],
                               fill=(150, 190, 235, 22))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(26)))

    if state == "post2":
        # নতুন নোটিফিকেশন ওভারলে
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        od.rounded_rectangle([116, 470, 964, 1470], 22, fill=(8, 10, 14, 226),
                             outline=(214, 70, 60, 255), width=5)
        t1 = sk.B().image("DU Confession · নতুন পোস্ট", 30, (238, 120, 104, 255))
        ov.alpha_composite(t1, (146, 500))
        y = 566
        for ln in wrap_lines("পার্ট টু: আরিফ, তোর গার্লফ্রেন্ড আমার সঙ্গে প্রেম করছে না। "
                             "কিন্তু যার সঙ্গে করছে, সে তোর টেবিলেই বসে আছে। আর সে এখন তোর "
                             "দিকে তাকিয়ে হাসছে।", 34, 760)[:9]:
            img = sk.B().image(ln, 34, (246, 240, 232, 255))
            ov.alpha_composite(img, (150, y))
            y += 52
        t2 = sk.B().image("১ মিনিট আগে · ২.৩K", 24, (206, 150, 140, 255))
        ov.alpha_composite(t2, (150, y + 16))
        im = Image.alpha_composite(im, ov)
    return im


def shake(im, t, amp=3.2):
    dx = int(amp * math.sin(2 * math.pi * 2.3 * t) + amp * 0.6 * math.sin(2 * math.pi * 7.1 * t))
    dy = int(amp * 0.7 * math.cos(2 * math.pi * 2.9 * t))
    return ImageChops_offset(im, dx, dy)


def ImageChops_offset(im, dx, dy):
    from PIL import ImageChops
    return ImageChops.offset(im, dx, dy)


# ------------------------------------------------------------ টাইটেল / কার্ড
def title_img():
    im = Image.new("RGBA", (W, H), (7, 8, 11, 255))
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(10 + 10 * (1 - u)), int(11 + 8 * (1 - u)),
                                       int(16 + 12 * (1 - u)), 255))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([-200, 500, 1200, 1700], fill=(150, 60, 50, 60))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(180)))
    # ১৮+ ব্যাজ
    d.rounded_rectangle([70, 92, 250, 172], 16, fill=(178, 46, 40, 255))
    b = sk.B().image("১৮+", 46, (255, 246, 240, 255))
    im.alpha_composite(b, (100, 104))
    y = 640
    for ln, col, sz in (("কনফেশন পেজের", (246, 240, 232), 88),
                        ("কুত্তা", (232, 74, 64), 132)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.16)
    sub = sk.B().image("পার্ট ১/৩ · টিএসসি ক্যান্টিন, টেবিল ৩", 34, (168, 178, 196, 255))
    im.alpha_composite(sub, ((W - sub.width) // 2, y + 40))
    warn = sk.B().image("গালি আছে · বন্ধুদের ফাজলামি, কারও প্রতি ঘৃণা নয়", 26,
                        (150, 160, 178, 255))
    im.alpha_composite(warn, ((W - warn.width) // 2, H - 260))
    return im


def endcard_img():
    im = Image.new("RGBA", (W, H), (6, 6, 8, 255))
    y = 700
    for ln, col, sz in (("কে হাসছিল?", (246, 240, 232), 92),
                        ("কেউ একজন হাসছে", (246, 240, 232), 120),
                        ("পার্ট ২-এর জন্য ফলো করুন", (232, 74, 64), 56)):
        img = sk.B().image(ln, sz, tuple(col) + (255,))
        im.alpha_composite(img, ((W - img.width) // 2, y))
        y += int(sz * 1.5)
    return im


# ------------------------------------------------------------ ক্যান্টিন ফ্রেম
def fig_frame(t, who_active=None, cam=None, zoom=1.0, xs=None, scale=1.55,
              extra=None, mood=None, faces=None):
    layers, fore, ground = canteen()
    figs = []
    xs = xs or XS
    for key, ch in CAST.items():
        if key not in xs:
            continue
        p = dict(sk.STAND, x=xs[key], turn=0.0)
        p = sk.add(p, dict(lean=0.8 * math.sin(2 * math.pi * 0.26 * t + hash(key) % 7),
                           bob=-1.8 * math.sin(2 * math.pi * 0.26 * t + hash(key) % 5),
                           head=0.5 * math.sin(2 * math.pi * 0.19 * t + hash(key) % 3)))
        if faces and key in faces:
            p.update(faces[key])
        if mood and key in mood:
            p.update(mood[key])
        figs.append(sk.fig_at(p, ch, ground=ground, scale=scale))
    im = sk.compose(layers, figs, cam=cam or {}, fore=fore)
    return im


def name_card(im, key, u=1.0):
    """ফ্রিজ-ফ্রেম নাম/উপাধি কার্ড।"""
    ch = CAST[key]
    col = tuple(ch["col"])
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    a = int(240 * u)
    d.rectangle([0, 1290, W, 1560], fill=(6, 8, 12, int(150 * u)))
    d.rectangle([70, 1310, 82, 1540], fill=col + (a,))
    nm = sk.B().image(ch["name"], 62, col + (a,))
    lay.alpha_composite(nm, (108, 1318))
    rl = sk.B().image(ch["role"], 30, (232, 236, 244, a))
    lay.alpha_composite(rl, (112, 1404))
    tg = sk.B().image(ch["tag"], 25, (168, 178, 196, a))
    lay.alpha_composite(tg, (112, 1456))
    return Image.alpha_composite(im.convert("RGBA"), lay)


def clue_overlay(im, n, u):
    body = {
        1: "পোস্ট এসেছে রাত ২:৪৭-এ। তখন গ্রুপ চ্যাটে Active মাত্র দুজন।",
        2: "পোস্টে লেখা “বাাল” — মাঝখানে বাড়তি আ-কার। এই ভুল গ্রুপে শুধু একজন করে।",
        3: ("“ক্যান্টিনের তিন নম্বর টেবিলের •••… ” — পোস্টকারী আমাদের টেবিল চেনে।" if FB
            else "“ক্যান্টিনের তিন নম্বর টেবিলের শালারা… ” — পোস্টকারী আমাদের টেবিল চেনে।"),
    }[n]
    lines = wrap_lines(body, 38, W - 210)
    h = 292 + len(lines) * int(38 * 1.34) + 26
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([56, 176, W - 56, h], 22, fill=(10, 12, 18, 238),
                        outline=(196, 52, 44, 255), width=5)
    kl = sk.B().image(f"ক্লু {['১', '২', '৩'][n - 1]}", 60, (232, 74, 64, 255))
    lay.alpha_composite(kl, (96, 200))
    text_block(lay, body, 38, (96, 296), W - 210, (238, 232, 224))
    return Image.alpha_composite(im.convert("RGBA"), lay)


def subtitle(im, text, col, label, alpha):
    if alpha <= 0.02:
        return im
    size = 50
    s = sk.B().image(text, size, (250, 246, 238, 255))
    if s.width > 940:
        size = int(size * 940 / s.width)
        s = sk.B().image(text, size, (250, 246, 238, 255))
    x, y = (W - s.width) // 2, 1600
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for i in range(360):
        gd.line([(0, H - 360 + i), (W, H - 360 + i)],
                fill=(2, 4, 8, int(212 * alpha * (i / 360) ** 1.35)))
    im = Image.alpha_composite(im.convert("RGBA"), grad)
    sh = sk.B().image(text, size, (0, 0, 0, int(205 * alpha)))
    for dx, dy in ((2, 3), (-2, 3), (2, -3), (-2, -3)):
        im.alpha_composite(sh, (x + dx, y + dy))
    if alpha < 1:
        s = s.copy()
        s.putalpha(s.split()[-1].point(lambda v: int(v * alpha)))
    im.alpha_composite(s, (x, y))
    lab = sk.B().image(label, 23, tuple(col) + (int(232 * alpha),))
    im.alpha_composite(lab, (x, y - 34))
    bar = Image.new("RGBA", (6, 46), tuple(col) + (int(255 * alpha),))
    im.alpha_composite(bar, (x - 29, y + 8))
    return im


def sub_alpha(t, a0, a1, fade=0.18):
    return max(0.0, min(1.0, min((t - a0) / fade, (a1 - t) / fade)))


def subs_for(shot, t):
    """লাইনের বাক্য-ভাগ করে সময়-ভিত্তিক সাবটাইটেল।"""
    key = shot.get("line")
    if not key or t < shot["a0"] - 0.1 or t > shot["a0"] + shot["alen"] + 0.35:
        return None
    text = (LINE_TEXT_FB.get(key) or LINE_TEXT.get(key, "")) if FB else LINE_TEXT.get(key, "")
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
            a = sub_alpha(t, t0 + acc, t0 + acc + d, 0.16)
            col = tuple(CAST[shot["who"]]["col"]) if shot.get("who") else (232, 74, 64)
            return (p + "।", col, SUBS.get(key, "ন্যারেটর"), a)
        acc += d
    return None


# ============================================================ ফ্রেম
_ENV = {}


def env(key):
    if key not in _ENV:
        path = os.path.join(CONF, key + ".mp3")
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


def frame(t):
    P = plan()
    shot = next((s for s in P if s["t0"] <= t < s["t1"]), P[-1])
    local = t - shot["t0"]
    kind = shot["k"]

    if kind == "phone":
        state = shot.get("view", "hook")
        if "phone" not in _PLATE:
            _PLATE["phone"] = phone_img("hook")
            _PLATE["phone2"] = phone_img("post2")
        base = _PLATE["phone2"] if state == "post2" else _PLATE["phone"]
        im = shake(base, t, 2.6 if state == "hook" else 1.4)
        im = sk.vignette(im.convert("RGB"), 0.34)
        im = sk.grain(im, seed=int(t * 24) + 5, amount=3.0).convert("RGBA")
        # নোটিফিকেশন পপ
        if state == "hook" and local > 0.35:
            pop = 1.0 - min(1.0, max(0.0, (local - 0.35) / 0.25))
            if pop > 0.02:
                lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                ImageDraw.Draw(lay).rectangle([0, 0, W, H],
                                              fill=(255, 255, 255, int(90 * pop)))
                im = Image.alpha_composite(im, lay)

    elif kind == "title":
        u = min(1.0, local / 0.5)
        im = title_img()
        sc = 1.04 - 0.04 * u
        im = im.resize((int(W * sc), int(H * sc)), Image.LANCZOS).crop(
            (int((W * sc - W) / 2), int((H * sc - H) / 2),
             int((W * sc - W) / 2) + W, int((H * sc - H) / 2) + H))
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 6, amount=3.2).convert("RGBA")

    elif kind == "wide":
        if shot.get("line") == "n_sus45":
            cam = None          # নিচে ক্লোজআপই আঁকা হয় — বড় শটটা অযথা রেন্ডার নয়
        else:
            cam = dict(zoom=1.12 + 0.04 * (local / shot["dur"]))
            base = fig_frame(t, cam=cam, scale=1.98)
            base = sk.grade(base.convert("RGB"), cold=-0.12, contrast=1.06, sat=1.02)
            base = sk.vignette(base, 0.26)
            im = sk.grain(base, seed=int(t * 24) + 7, amount=3.0).convert("RGBA")
        if shot.get("line") == "n_sus45":
            # চারজনের দিকে কাট-কাট ক্লোজআপ
            step = int(local / 1.15) % 4
            who = list(CAST)[step]
            xs = {who: 540}
            base2 = fig_frame(t, xs=xs, scale=2.15, cam=dict(zoom=1.08))
            base2 = sk.grade(base2.convert("RGB"), cold=-0.10, contrast=1.08, sat=1.03)
            base2 = sk.vignette(base2, 0.34)
            im = sk.grain(base2, seed=int(t * 24) + 8, amount=3.4).convert("RGBA")

    elif kind == "card":
        who = shot["who"]
        u = min(1.0, local / 0.35)
        xs = {who: 540}
        base = fig_frame(t, xs=xs, scale=2.05, cam=dict(zoom=1.16),
                         faces={who: dict(turn=0.22, mood=0.18)})
        base = sk.grade(base.convert("RGB"), cold=-0.10, contrast=1.07, sat=1.03)
        base = sk.vignette(base, 0.32)
        base = name_card(base.convert("RGBA"), who, u)
        im = sk.grain(base.convert("RGB"), seed=int(t * 24) + 9, amount=3.2).convert("RGBA")

    elif kind == "line":
        who = shot["who"]
        m = mouth(shot["line"], local - shot["lead"])
        p_extra = dict(mouth=m, nod=0.26 * m,
                       brow=-0.6 if who in ("tanya", "rafi") else -0.2,
                       mood=0.0 if who != "nusrat" else -0.1)
        listener = {"tanya": "rafi", "rafi": "tanya", "nusrat": "tanya",
                    "arif": "nusrat"}[who]
        xs = {who: 520, listener: 982}
        faces = {who: p_extra,
                 listener: dict(turn=-0.4, brow=0.3 if who != "rafi" else -0.4,
                                mood=0.15)}
        base = fig_frame(t, xs=xs, scale=2.12, cam=dict(zoom=1.06), faces=faces)
        base = sk.grade(base.convert("RGB"), cold=-0.10, contrast=1.07, sat=1.03)
        base = sk.vignette(base, 0.32)
        im = sk.grain(base, seed=int(t * 24) + 10, amount=3.2).convert("RGBA")

    elif kind == "chorus":
        u = local / shot["dur"]
        base = fig_frame(t, scale=1.84, cam=dict(zoom=1.01 + 0.07 * u),
                         faces={k_: dict(brow=-0.7, mouth=0.55, mood=-0.3) for k_ in CAST})
        base = sk.grade(base.convert("RGB"), cold=-0.06, contrast=1.1, sat=1.05)
        base = sk.vignette(base, 0.34)
        im = sk.grain(base, seed=int(t * 24) + 11, amount=3.4).convert("RGBA")
        # হোয়াইট ইমপ্যাক্ট ফ্ল্যাশ (প্রথম ২ ফ্রেম)
        if local < 0.12:
            lay = Image.new("RGBA", (W, H), (255, 250, 240, int(210 * (1 - local / 0.12))))
            im = Image.alpha_composite(im, lay)
        cap_lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(cap_lay).rounded_rectangle([60, 470, W - 60, 640], 18,
                                                  fill=(8, 8, 10, 205))
        cap_txt = ("খুঁজে বের করব — ওই •••কে আজই" if FB
                   else "খুঁজে বের করব — ওই কুত্তার বাচ্চাকে আজই")
        cap = sk.B().image(cap_txt, 36,
                           (250, 246, 238, 255))
        if cap.width > W - 160:
            cap = cap.resize((W - 160, int(cap.height * (W - 160) / cap.width)), Image.LANCZOS)
        cap_lay.alpha_composite(cap, ((W - cap.width) // 2, 470 + (170 - cap.height) // 2))
        im = Image.alpha_composite(im, cap_lay)

    elif kind == "clue":
        n = shot["n"]
        u = min(1.0, local / shot["dur"])
        base = fig_frame(t, scale=1.66, cam=dict(zoom=1.01 + 0.05 * u))
        base = sk.grade(base.convert("RGB"), cold=-0.06, contrast=1.1, sat=1.02)
        base = sk.vignette(base, 0.34)
        im = clue_overlay(base, n, u)
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 12, amount=3.4).convert("RGBA")

    elif kind == "phones":
        # চারটা ফোন একসঙ্গে বাজছে — টেবিলের ওপর ঝুঁকে থাকা চারজন
        u = local / shot["dur"]
        base = fig_frame(t, scale=1.72, cam=dict(zoom=1.0 + 0.05 * u),
                         faces={k_: dict(brow=0.9, mouth=0.35, eyes=1.0) for k_ in CAST})
        base = sk.grade(base.convert("RGB"), cold=-0.06, contrast=1.1, sat=1.0)
        base = sk.vignette(base, 0.38)
        im = sk.grain(base, seed=int(t * 24) + 13, amount=3.6).convert("RGBA")
        # নোটিফিকেশন কার্ড
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rounded_rectangle([90, 300, W - 90, 560], 22, fill=(10, 12, 18, 236),
                            outline=(214, 70, 60, 255), width=5)
        t1 = sk.B().image("DU Confession", 34, (238, 120, 104, 255))
        lay.alpha_composite(t1, (130, 330))
        t2 = sk.B().image("নতুন পোস্ট · ১ মিনিট আগে", 40, (246, 240, 232, 255))
        lay.alpha_composite(t2, (130, 400))
        t3 = sk.B().image("সবার ফোন একসঙ্গে বাজল", 28, (170, 180, 198, 255))
        lay.alpha_composite(t3, (130, 470))
        im = Image.alpha_composite(im, lay)

    elif kind == "reveal":
        # প্রথমে ফোনে নতুন পোস্ট, পরে চারজনের মুখ
        frac = local / shot["dur"]
        if frac < 0.30:
            if "phone" not in _PLATE:
                _PLATE["phone"] = phone_img("hook")
                _PLATE["phone2"] = phone_img("post2")
            im = shake(_PLATE["phone2"], t, 1.8)
            im = sk.vignette(im.convert("RGB"), 0.36)
            im = sk.grain(im, seed=int(t * 24) + 14, amount=3.2).convert("RGBA")
        else:
            who = ["rafi", "tanya", "nusrat", "arif"][int((frac - 0.30) / 0.175) % 4]
            xs = {who: 520, "arif" if who != "arif" else "rafi": 1010}
            faces = {who: dict(brow=0.7, mouth=0.3)}
            if who == "nusrat":
                faces[who] = dict(mood=0.45, mouth=0.1)          # আবছা হাসি
            base = fig_frame(t, xs=xs, scale=2.12, cam=dict(zoom=1.06), faces=faces)
            base = sk.grade(base.convert("RGB"), cold=-0.04, contrast=1.1, sat=1.0)
            base = sk.vignette(base, 0.4)
            im = sk.grain(base, seed=int(t * 24) + 15, amount=3.6).convert("RGBA")

    else:   # endcard
        im = endcard_img()
        im = sk.grain(im.convert("RGB"), seed=int(t * 24) + 16, amount=3.0).convert("RGBA")

    # ---------------- সাবটাইটেল
    s = subs_for(shot, t)
    if kind in ("line", "wide", "card", "clue", "reveal", "phone", "phones") and s:
        txt, col, lab, a = s
        im = subtitle(im, txt, col, lab, a)

    return im.convert("RGB")


# ============================================================ অডিও
def build_audio(out):
    sr = 44100
    D = total_dur()
    n = int(D * sr) + sr
    t = np.arange(n) / sr
    mixd = np.zeros(n, np.float32)

    # ---- লো-ফাই বিট (৮৪ BPM), ক্লু-তে টেনশন, ক্লিফহ্যাঙ্গারে নীরবতা
    beat_on = np.ones(n, np.float32)

    def bt(note_t0, dur_, freq, amp, wave_="sine", env_pow=1.6):
        i0 = int(note_t0 * sr)
        m = int(dur_ * sr)
        if i0 >= n or m <= 0:
            return
        m = min(m, n - i0)
        tt = np.arange(m) / sr
        e = np.exp(-tt * 6.0)
        if wave_ == "sine":
            s = np.sin(2 * np.pi * freq * tt)
        elif wave_ == "tri":
            s = 2 * np.abs(2 * ((tt * freq) % 1.0) - 1) - 1
        else:
            s = np.sin(2 * np.pi * freq * tt * (1 + 0.5 * np.exp(-tt * 30)))
        mixd[i0:i0 + m] += (s * e * amp).astype(np.float32)

    def noise(t0, dur_, amp, lo=1200, hi=9000, decay=22.0):
        i0 = int(t0 * sr)
        m = int(dur_ * sr)
        if i0 >= n or m <= 0:
            return
        m = min(m, n - i0)
        rng = np.random.default_rng(int(t0 * 1000) % 9999)
        s = rng.normal(0, 1, m).astype(np.float32)
        # সরল ব্যান্ড-পাস (difference of one-poles)
        s = np.convolve(s, np.ones(3) / 3, mode="same").astype(np.float32)
        tt = np.arange(m) / sr
        mixd[i0:i0 + m] += s * np.exp(-tt * decay) * amp

    # বিট: সেকেন্ড ২০ থেকে ১০৬ পর্যন্ত
    bpm = 84.0
    step = 60.0 / bpm / 2.0
    t0 = 20.0
    while t0 < 106.0:
        k = int(round((t0 - 20.0) / step))
        if k % 4 == 0:
            bt(t0, 0.30, 52, 0.16)                    # কিক
        if k % 4 == 2:
            noise(t0, 0.12, 0.05, decay=40)           # স্নেয়ার-ঝাপসা
        noise(t0, 0.05, 0.018, decay=70)              # হাই-হ্যাট
        if k % 8 == 0:
            bt(t0, 0.55, 98, 0.05, "tri")             # বেস
        t0 += step
    # ক্লু-তে বিট কম
    for sp in plan():
        if sp["k"] in ("clue", "reveal", "phones"):
            i0, i1 = int(sp["t0"] * sr), min(n, int((sp["t1"] + 1.0) * sr))
            beat_on[i0:i1] = 0.25
    mixd *= beat_on * 0.9

    # টেনশন ড্রোন (ক্লু)
    for sp in plan():
        if sp["k"] in ("clue", "phones", "reveal"):
            i0, i1 = int(sp["t0"] * sr), min(n, int(sp["t1"] * sr))
            m = i1 - i0
            if m > 0:
                tt = np.arange(m) / sr
                dr = (0.045 * np.sin(2 * np.pi * 58 * tt) +
                      0.02 * np.sin(2 * np.pi * 87 * tt + 1.1))
                mixd[i0:i1] += dr.astype(np.float32)

    # ---- SFX
    def pop(t0, amp=0.30):
        bt(t0, 0.12, 880, amp, "sine")
        bt(t0 + 0.02, 0.10, 1320, amp * 0.5, "sine")

    def trombone(t0, amp=0.26):
        for i, f in enumerate((392, 370, 349, 330)):
            st = t0 + i * 0.22
            i0 = int(st * sr)
            m = int(0.30 * sr)
            if i0 >= n:
                break
            m = min(m, n - i0)
            tt = np.arange(m) / sr
            vib = 1 + 0.012 * np.sin(2 * np.pi * 5.5 * tt)
            s = (np.sin(2 * np.pi * f * vib * tt) + 0.4 * np.sin(2 * np.pi * f * 2 * vib * tt))
            e = np.minimum(1, tt / 0.03) * np.exp(-tt * 3.0)
            mixd[i0:i0 + m] += (s * e * amp).astype(np.float32)

    def smash(t0, amp=0.30):
        noise(t0, 0.5, amp, decay=14)
        bt(t0, 0.20, 2400, amp * 0.4)
        bt(t0 + 0.03, 0.16, 3200, amp * 0.3)

    def buzz(t0, dur_=0.16, amp=0.10):
        i0 = int(t0 * sr)
        m = int(dur_ * sr)
        if i0 >= n:
            return
        m = min(m, n - i0)
        tt = np.arange(m) / sr
        s = np.sign(np.sin(2 * np.pi * 92 * tt)) * 0.6 + np.sin(2 * np.pi * 184 * tt) * 0.4
        mixd[i0:i0 + m] += (s * amp).astype(np.float32)

    # ---- কণ্ঠ বসানো + লাইন-শটের SFX
    for sp in plan():
        if sp.get("line"):
            a, d = apcm(sp["line"])
            i0 = int(sp["a0"] * sr)
            seg = a[:max(0, n - i0)]
            mixd[i0:i0 + len(seg)] += seg * 1.0
        if sp["k"] == "phone":
            pop(sp["t0"] + 0.35)
            trombone(sp["t1"] - 1.5)
        if sp["k"] == "title":
            pop(sp["t0"] + 0.1)
        if sp["k"] == "phones":
            for i in range(4):
                buzz(sp["t0"] + 0.15 + i * 0.42)
            pop(sp["t0"] + 0.05)
        if sp["k"] == "chorus":
            pop(sp["t0"] + 0.02)
            trombone(sp["t0"] + 1.1, 0.2)
        if sp["k"] == "reveal":
            smash(sp["t1"] - 1.2)
            trombone(sp["t1"] - 0.9)
            pop(sp["t0"] + 0.1)
        if sp["k"] == "endcard":
            trombone(sp["t0"] + 0.3)
    # কোরাস “চুতমারানি!” ×৪ (থাকলে)
    ch = [os.path.join(CONF, f"chorus_{n_}.mp3") for n_ in "abcd"]
    if FB:
        for sp in plan():
            if sp["k"] == "chorus":
                for i in range(4):
                    i0 = int((sp["t0"] + 0.08 + i * 0.34) * sr)
                    m = int(0.42 * sr)
                    m = min(m, n - i0)
                    tt = np.arange(m) / sr
                    bp = (np.sin(2 * np.pi * 1000 * tt) +
                          0.28 * np.sin(2 * np.pi * 2000 * tt)).astype(np.float32)
                    env = np.minimum(1, tt / 0.008) * np.minimum(1, (0.42 - tt) / 0.01)
                    mixd[i0:i0 + m] += bp * env * 0.26
    if not FB and all(os.path.exists(p) for p in ch):
        for sp in plan():
            if sp["k"] in ("chorus", "title"):
                at = sp["t0"] + 0.05 if sp["k"] == "chorus" else sp["t0"] + 0.6
                for i, p in enumerate(ch):
                    a2, _ = apcm(os.path.basename(p)[:-4])
                    i0 = int((at + i * 0.02) * sr)
                    seg = a2[:max(0, n - i0)]
                    mixd[i0:i0 + len(seg)] += seg * 0.55

    mixd = np.tanh(mixd * 1.15) * 0.92
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(mixd, -1, 1) * 32767).astype(np.int16).tobytes())
    return out


# ============================================================ রেন্ডার
def render(out, start=0.0, end=None):
    import imageio_ffmpeg
    end = total_dur() if end is None else end
    n0, n1 = int(start * FPS), int(end * FPS)
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    wav = os.path.join(BUILD, "conf-audio.wav")
    if not os.path.exists(wav):
        build_audio(wav)
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-ss", f"{start:.3f}", "-t", f"{end - start:.3f}", "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", "23",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "160k", "-shortest",
           "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n0, n1):
        p.stdin.write(frame(i / FPS).tobytes())
        if i % 48 == 0:
            print(f"  frame {i}/{n1}  ({i / FPS:.1f}s / {total_dur():.1f}s)", flush=True)
    p.stdin.close()
    p.wait()
    return out


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    P = plan()
    print("shots:", len(P), " total:", round(total_dur(), 2), "s")
    for s in P:
        print(f"  {s['k']:8s} {s['t0']:7.2f} → {s['t1']:7.2f}"
              f"  {s.get('line') or ''}")
    if "--stills" in sys.argv:
        for tt in (1.0, 18.5, 24.0, 30.0, 45.0, 62.0, 70.0, 96.0, 108.0, 118.0):
            if tt >= total_dur():
                continue
            im = frame(tt)
            im.resize((360, 640), Image.LANCZOS).save(
                os.path.join(BUILD, f"conf-still-{int(tt * 10):04d}.png"))
        print("stills ok")
    elif "--audio" in sys.argv:
        print(build_audio(os.path.join(BUILD, "conf-audio.wav")))
    elif "--frames" in sys.argv:
        a, b = float(sys.argv[sys.argv.index("--frames") + 1]), None
        if "--to" in sys.argv:
            b = float(sys.argv[sys.argv.index("--to") + 1])
        print(render(os.path.join(BUILD, "conf-test.mp4"), a, b))
    else:
        print(render(os.path.join(BUILD, "confession-part1.mp4")))
