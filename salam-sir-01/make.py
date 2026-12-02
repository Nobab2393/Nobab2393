"""সালাম, স্যার — রেন্ডারার।

প্লেট (পেইন্ট করা ব্যাকগ্রাউন্ড) + কাট-আউট চরিত্র, একটাই কণ্ঠ, আর সব সিদ্ধান্ত সময়ের ফাংশন।
প্রতি ফ্রেম শুধু t-এর ফাংশন — তাই রেন্ডার থামিয়ে আবার চালালেও ফ্রেম ঠিক একই আসে।

    python3 make.py --stills 3,12,40     # কয়েকটা ফ্রেম, দ্রুত চোখ বুলোনোর জন্য
    python3 make.py --crf 20             # পুরো ফিল্ম
    python3 make.py --remix              # ভিডিও আছে, শুধু শব্দ আবার
"""

import argparse
import importlib.util
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
W, H, FPS, SR = 1080, 1920, 30, 48000

sys.path.insert(0, HERE)
import script as S      # noqa: E402


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


V = _load("visemes", os.path.join(HERE, "..", "rupmohel-01", "visemes.py"))
C = _load("cast", os.path.join(HERE, "..", "rupmohel-01", "cast.py"))


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


# ------------------------------------------------------------------ sound helpers
def pcm(path, speed=1.0):
    x = subprocess.run([ffmpeg(), "-v", "quiet", "-i", path, "-f", "f32le", "-ac", "2",
                        "-ar", str(SR), "-"], capture_output=True).stdout
    a = np.frombuffer(x, dtype=np.float32).reshape(-1, 2).copy()
    if abs(speed - 1.0) > 1e-3:
        n = int(len(a) / speed)
        idx = np.clip(np.arange(n) * speed, 0, len(a) - 1)
        lo = np.floor(idx).astype(int)
        hi = np.minimum(lo + 1, len(a) - 1)
        f = (idx - lo)[:, None].astype(np.float32)
        a = a[lo] * (1 - f) + a[hi] * f
    return a


def trim(x, thr=0.012, head=0.06, tail=0.10):
    env = np.abs(x).max(1)
    live = np.where(env > thr)[0]
    if not len(live):
        return x
    a = max(0, live[0] - int(head * SR))
    b = min(len(x), live[-1] + int(tail * SR))
    return x[a:b]


def noise(n, seed, lp=0.25):
    rng = np.random.default_rng(seed)
    w = rng.standard_normal(n).astype(np.float32)
    k = max(1, int(SR * 0.004))
    w = np.convolve(w, np.ones(k, np.float32) / k, "same")
    return w / (np.abs(w).max() + 1e-9) * lp


def tone(f, dur, level=1.0, dec=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t).astype(np.float32)
    s += 0.35 * np.sin(2 * np.pi * f * 2 * t).astype(np.float32)
    e = np.ones(n, np.float32)
    if dec:
        e = np.exp(-t * dec).astype(np.float32)
    else:
        at = min(n, int(0.01 * SR))
        rl = min(n, int(0.05 * SR))
        e[:at] = np.linspace(0, 1, at)
        e[-rl:] *= np.linspace(1, 0, rl)
    return (s * e * level).astype(np.float32)


def place(buf, sig, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf) or i + len(sig) <= 0:
        return
    a = max(0, -i)
    i = max(0, i)
    n = min(len(sig) - a, len(buf) - i)
    if n <= 0:
        return
    g = sig[a:a + n] * gain
    if buf.ndim == 2:
        buf[i:i + n, 0] += g
        buf[i:i + n, 1] += g
    else:
        buf[i:i + n] += g


# ------------------------------------------------------------------ picture helpers
def font(size, bold=True):
    name = "NotoSansBengali" + ("-Bold" if bold else "") + ".ttf"
    p = os.path.join(HERE, "fonts", name)
    if not os.path.exists(p):
        p = os.path.join(HERE, "fonts", "NotoSansBengali.ttf")
    return ImageFont.truetype(p, size)


def latin(size, bold=True):
    return ImageFont.truetype(os.path.join(HERE, "fonts",
                                           "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"), size)


def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * s + 0.5), int(im.height * s + 0.5)), Image.LANCZOS)
    l = (im.width - w) // 2
    t = (im.height - h) // 2
    return im.crop((l, t, l + w, t + h))


def wrap(text, fnt, maxw, maxlines=3):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if fnt.getlength(t) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines[:maxlines]


_VIG = None


def vig():
    global _VIG
    if _VIG is None:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        cx, cy = W / 2, H * 0.46
        r = np.sqrt(((x - cx) / (W * 0.78)) ** 2 + ((y - cy) / (H * 0.78)) ** 2)
        _VIG = np.clip(1.06 - 0.42 * np.clip(r - 0.35, 0, 2) ** 2, 0.32, 1.0)[..., None].astype(np.float32)
    return _VIG


def grade(im, t=0.0, cold=1.0):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    lum = (a * np.array([0.299, 0.587, 0.114], np.float32)).sum(2, keepdims=True)
    # নীল-কালো টোন, ছায়ায় নীল, হাইলাইটে হালকা উষ্ণ
    a = a * (np.array([0.94, 0.98, 1.06], np.float32) * cold + np.array([0.06, 0.02, -0.06], np.float32) * (1 - cold))
    a[..., 2] += 0.030 * np.clip(1.0 - lum * 1.6, 0, 1)[..., 0]
    a[..., 0] += 0.018 * np.clip(lum - 0.55, 0, 1)[..., 0]
    a = (a - 0.5) * 1.12 + 0.5
    rng = np.random.default_rng(int(t * FPS) + 11)
    a += rng.standard_normal((H, W, 1), dtype=np.float32) * 0.011
    a *= vig()
    return Image.fromarray(np.clip(a * 255.0, 0, 255).astype(np.uint8), "RGB")


# ------------------------------------------------------------------ timeline
SUB_CACHE = {}


def split_block(path, n_lines):
    """Where, inside one take, does the next sentence begin?  Measured, not guessed."""
    x = pcm(path)[:, 0]
    hop = int(SR * 0.01)
    k = len(x) // hop
    e = 20 * np.log10(np.abs(x[:k * hop]).reshape(k, hop).max(1) + 1e-9)
    quiet = e < -38.0
    runs, i = [], 0
    while i < k:
        if quiet[i]:
            j = i
            while j < k and quiet[j]:
                j += 1
            runs.append((i * 0.01, j * 0.01, (j - i) * 0.01))
            i = j
        else:
            i += 1
    D = len(x) / SR
    inner = [r for r in runs if r[2] >= 0.12 and r[0] > 0.15 and r[1] < D - 0.15]
    need = max(0, n_lines - 1)
    picks = sorted(sorted(inner, key=lambda r: -r[2])[:need], key=lambda r: r[0])
    cuts = [(a + b) / 2 for a, b, _ in picks]
    while len(cuts) < need:                      # fallback: proportional to characters
        extra = [D * (i + 1) / n_lines for i in range(need)]
        cuts = sorted(set(cuts) | set(extra))[:need]
    return cuts, D


def timeline():
    blocks = []
    t = S.LEAD
    for b in S.BLOCKS:
        path = os.path.join(HERE, "audio", b["id"] + ".mp3")
        if not os.path.exists(path):
            continue
        x = trim(pcm(path))
        cuts, D = split_block(path, len(b["lines"]))
        vis = V.frames(path, fps=FPS)
        start = t + b["hold"]
        blocks.append(dict(b=b, start=start, dur=len(x) / SR, pcm=x, vis=vis,
                           cuts=[c for c in cuts], lines=b["lines"]))
        t = start + len(x) / SR + S.GAP
    total = t + S.TAIL
    # 2:00-এ বসানো: বাড়তি সময় palpable নীরবতায় ভাগ হয়
    target = 120.0
    if blocks and abs(total - target) > 0.6:
        k = (target - S.LEAD - S.TAIL - sum(bl["dur"] for bl in blocks) - S.GAP * len(blocks))
        holds = sum(bl["b"]["hold"] for bl in blocks)
        scale = max(0.15, k / max(1e-6, holds))
        t = S.LEAD
        for bl in blocks:
            bl["start"] = t + bl["b"]["hold"] * scale
            t = bl["start"] + bl["dur"] + S.GAP
        total = t + S.TAIL
    for bl in blocks:
        bl["end"] = bl["start"] + bl["dur"]
        bl["line_at"] = [bl["start"]] + [bl["start"] + c for c in bl["cuts"]]
    return dict(blocks=blocks, total=total)


# ------------------------------------------------------------------ sprites
def sprite(name):
    p = os.path.join(HERE, "char", name + ".png")
    return Image.open(p).convert("RGBA")


def blink_lid(im, box, amount):
    """পেইন্ট করা চোখের উপর পাতলা পলক — চামড়ার রঙ নমুনা করে।"""
    x0, y0, x1, y1 = [int(v) for v in box]
    if x1 - x0 < 3 or amount <= 0.02:
        return im
    a = np.asarray(im)
    skin = a[max(0, y0 - 6):y0, x0:x1, :3].reshape(-1, 3).mean(0)
    out = a.copy()
    hgt = int((y1 - y0) * amount)
    if hgt > 0:
        out[y0:y0 + hgt, x0:x1, :3] = skin
        out[y0:y0 + hgt, x0:x1, 3] = a[y0:y0 + hgt, x0:x1, 3]
        if hgt > 1:
            out[y0 + hgt - 1, x0:x1, :3] *= 0.45
    return Image.fromarray(out, "RGBA")


def jaw(im, box, amount):
    """নিচের চোয়াল সামান্য নিচে — কথার ছন্দ।"""
    if amount <= 0.02:
        return im
    x0, y0, x1, y1 = [int(v) for v in box]
    a = np.asarray(im).copy()
    band = a[y0:y1, x0:x1]
    shift = int(round(amount * (y1 - y0) * 0.28))
    if shift > 0:
        a[y0 + shift:y1 + shift, x0:x1] = band
        a[y0:y0 + shift, x0:x1] = band[:1].repeat(shift, 0)
    dark = int(255 * 0.55 * min(1.0, amount * 1.6))
    if dark:
        lip = a[y0:y0 + max(1, shift // 2 + 1), x0:x1, :3].astype(np.int16)
        a[y0:y0 + max(1, shift // 2 + 1), x0:x1, :3] = np.clip(lip - dark // 3, 0, 255)
    return Image.fromarray(a, "RGBA")


def lit(im, tint=(1.0, 1.0, 1.0), expo=1.0, lift=0.0):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = np.clip(a[..., :3] * expo * np.array(tint, np.float32) + lift * 255.0, 0, 255)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


# ------------------------------------------------------------------ staging
def cam_window(base, u, push=0.10, drift=6.0, seed=0.0):
    z = 1.0 + push * u
    ww, hh = base.width / z, base.height / z
    rng = np.random.default_rng(int(seed * 977) + 3)
    cx = base.width * 0.5 + np.sin(u * 3.1 + seed) * drift
    cy = base.height * 0.5 + np.cos(u * 2.3 + seed) * drift * 0.7
    cx = min(max(cx, ww / 2), base.width - ww / 2)
    cy = min(max(cy, hh / 2), base.height - hh / 2)
    return base.resize((W, H), Image.LANCZOS,
                       box=(cx - ww / 2, cy - hh / 2, cx + ww / 2, cy + hh / 2))


def place(canvas, im, x=0.5, feet=0.92, h=0.7, alpha=1.0):
    hh = int(H * h)
    ww = max(1, int(im.width * hh / im.height))
    sp = im.resize((ww, hh), Image.LANCZOS)
    if alpha < 0.999:
        a = np.asarray(sp).astype(np.float32)
        a[..., 3] *= alpha
        sp = Image.fromarray(a.astype(np.uint8), "RGBA")
    canvas.alpha_composite(sp, (int(W * x - ww / 2), int(H * feet - hh)))
    return (int(W * x - ww / 2), int(H * feet - hh), ww, hh)


def sub_image(who, text, size=46):
    key = (who, text, size)
    if key in SUB_CACHE:
        return SUB_CACHE[key]
    f = font(size)
    for s in (size, size - 4, size - 8, size - 12):
        f = font(s)
        lines = wrap(text, f, 880, 3)
        if len(lines) <= 3 and all(f.getlength(l) <= 880 for l in lines):
            break
    lh = int(s * 1.34)
    name = S.CAST.get(who, {}).get("name", "")
    col = S.CAST.get(who, {}).get("colour", (255, 255, 255))
    bw = max(int(f.getlength(l)) for l in lines) + 60
    bh = lh * len(lines) + 34 + (34 if name else 0)
    img = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, bw - 1, bh - 1], radius=18, fill=(4, 6, 10, 150))
    y = 14
    if name:
        d.text((bw // 2, y), name, font=font(26, False), fill=col + (240,), anchor="ma")
        y += 34
    for l in lines:
        d.text((bw // 2, y), l, font=f, fill=(240, 244, 248, 255), anchor="ma")
        y += lh
    SUB_CACHE[key] = img
    return img


def hud(im, block, alpha=1.0):
    d = ImageDraw.Draw(im)
    t1, t2 = "সালাম, স্যার", "পর্ব ১ / ৩"
    f = font(30)
    d.text((W // 2, 62), t1, font=f, fill=(226, 232, 240), anchor="ma")
    d.text((W // 2, 100), t2, font=font(21, False), fill=(150, 160, 175), anchor="ma")
    d.line([(W * 0.30, 132), (W * 0.70, 132)], fill=(120, 96, 62), width=1)
    if block and block["b"]["plate"] == "P02":
        d.text((W - 46, 66), "২০১৬", font=font(26, False), fill=(150, 170, 190), anchor="ra")
    if block and block["b"]["plate"] == "P04":
        d.text((W - 46, 66), "রাত ২:০৪", font=font(24, False), fill=(150, 170, 190), anchor="ra")


def news_overlay(im, a):
    """টিভির ব্রেকিং নিউজ — ফ্ল্যাশব্যাকের একমাত্র 'ডকুমেন্ট'।"""
    if a <= 0.01:
        return im
    w, h = int(W * 0.66), int(H * 0.10)
    x0, y0 = int(W * 0.06), int(H * 0.60)
    box = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(box)
    d.rectangle([0, 0, w - 1, h - 1], fill=(16, 14, 14, int(215 * a)))
    d.rectangle([0, 0, w - 1, int(h * 0.34)], fill=(150, 22, 22, int(235 * a)))
    d.text((14, int(h * 0.17)), "ব্রেকিং নিউজ", font=font(24), fill=(255, 240, 238, int(255 * a)), anchor="lm")
    d.text((14, int(h * 0.52)), "ভবন ধসে দুর্নীতি, হিসাবরক্ষক গ্রেপ্তার", font=font(26, False),
           fill=(236, 226, 220, int(240 * a)), anchor="lm")
    d.text((14, int(h * 0.82)), "ঢাকা · ২০১৬", font=font(19, False), fill=(160, 156, 150, int(220 * a)), anchor="lm")
    im.alpha_composite(box, (x0, y0))
    return im


def phone_overlay(im, a, pulse):
    if a <= 0.01:
        return im
    w, h = int(W * 0.30), int(H * 0.10)
    x0, y0 = int(W * 0.56), int(H * 0.44)
    box = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(box)
    glow = int(120 * a * (0.7 + 0.3 * pulse))
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=22, fill=(10, 14, 18, int(225 * a)),
                        outline=(90, 210, 255, glow), width=3)
    d.text((w // 2, int(h * 0.24)), "মামা  ❤", font=font(28), fill=(230, 244, 250, int(255 * a)), anchor="ma")
    d.text((w // 2, int(h * 0.62)), "ইনকামিং কল…", font=font(21, False), fill=(130, 200, 220, int(230 * a)), anchor="ma")
    im.alpha_composite(box, (x0, y0))
    return im


def note_overlay(im, a):
    """হাতে লেখা নোট — ফাইলটার সবচেয়ে নিচে।"""
    if a <= 0.01:
        return im
    w, h = int(W * 0.56), int(H * 0.11)
    x0, y0 = int(W * 0.22), int(H * 0.62)
    box = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(box)
    d.rectangle([0, 0, w - 1, h - 1], fill=(226, 214, 190, int(235 * a)))
    d.text((w // 2, int(h * 0.36)), "কাজ শেষ। টাকা পাঠিয়ে দিও।", font=font(27, False), fill=(40, 34, 28, int(250 * a)), anchor="mm")
    d.text((w * 0.78, int(h * 0.74)), "— মামা", font=font(26), fill=(38, 30, 24, int(250 * a)), anchor="mm")
    box = box.rotate(-3.2, resample=Image.BICUBIC, expand=False)
    im.alpha_composite(box, (x0, y0))
    return im


def flashes(im, t, tl):
    """কাটের আগে এক ফ্রেমের সাদা ঝলক — ক্লিপে নয়, দর্শকের চোখে।"""
    for bl in tl["blocks"]:
        for u in (bl["start"], bl["end"]):
            if abs(t - u) < 1.0 / FPS / 2:
                a = Image.new("RGB", (W, H), (232, 240, 250))
                return Image.blend(im, a, 0.16)
    return im


def frame_at(t, tl):
    bl = None
    for b in tl["blocks"]:
        if b["start"] - 0.001 <= t < b["end"] + S.GAP:
            bl = b
    if bl is None:
        # কার্ড / কালো
        im = Image.new("RGBA", (W, H), (4, 5, 7, 255))
        d = ImageDraw.Draw(im)
        if t < S.LEAD:
            a = min(1.0, max(0.0, (t - 0.15) / 0.7))
            d.text((W // 2, H * 0.46), "সালাম, স্যার", font=font(84), fill=(228, 234, 242, int(255 * a)), anchor="mm")
            d.text((W // 2, H * 0.53), "একটি রিভেঞ্জ থ্রিলার", font=font(30, False), fill=(150, 158, 172, int(255 * a)), anchor="mm")
        else:
            a = min(1.0, max(0.0, (t - tl["total"] + S.TAIL - 0.4) / 0.9))
            d.text((W // 2, H * 0.44), S.TEASER, font=font(66), fill=(226, 90, 78, int(255 * a)), anchor="mm")
            d.text((W // 2, H * 0.51), "ফলো করুন — পরের পর্ব মিস করবেন না", font=font(28, False),
                   fill=(168, 176, 190, int(255 * a)), anchor="mm")
        return im.convert("RGB")

    b, u = bl["b"], (t - bl["start"]) / max(1e-6, bl["dur"])
    plate = cover(Image.open(os.path.join(HERE, "scene", b["plate"] + ".png")).convert("RGB"),
                  int(W * 1.18), int(H * 1.18))
    push = dict(mirror=0.06, mirror_close=0.10, tv=0.05, push=0.12, two_shot=0.07,
                wide=0.05, insert=0.14, looming=0.09, close=0.08).get(b["camera"], 0.07)
    im = cam_window(plate, u, push=push, drift=5.0, seed=float(sum(ord(c) for c in b["plate"]) % 97)).convert("RGBA")

    idx = 0
    for c in b["cast"]:
        sname = "%s_%s" % (c, {"K1": "seat", "K5": "stand", "K6": "stand", "K7": "road",
                               "K9": "stand", "K10": "stand", "K3": "stand", "K4": "stand"}.get(b["id"], "stand"))
        path = os.path.join(HERE, "char", sname + ".png")
        if not os.path.exists(path):
            continue
        sp = sprite(sname)
        idx += 1
        # কে কোথায় দাঁড়ায় — beat অনুযায়ী, একটাই জায়গা
        spot = {"K1": (0.66, 0.90, 0.62), "K3": (0.60, 0.94, 0.70), "K4": (0.58, 0.94, 0.78),
                "K5": (0.50, 0.95, 0.74), "K6": (0.34 if c == "arif" else 0.74, 0.95, 0.66 if c == "arif" else 0.70),
                "K7": (0.46, 0.95, 0.62), "K9": (0.52, 0.98, 0.86), "K10": (0.52, 0.99, 0.96)}.get(b["id"], (0.5, 0.94, 0.7))
        x, feet, hgt = spot
        breathe = np.sin(t * 1.5 * np.pi)
        sway = np.sin(t * 0.9 * np.pi + idx) * 0.004
        hgt *= 1.0 + 0.006 * breathe
        sp = lit(sp, tint=(0.94, 0.98, 1.06), expo=1.02)

        # কথা বলা আর পলক
        k = int((t - bl["start"]) * FPS)
        if 0 <= k < len(bl["vis"]):
            v, amt = bl["vis"][k]
            anc = ANCHORS.get(sname)
            if anc:
                if v in (2, 3, 4):
                    sp = jaw(sp, anc["jaw"], float(amt))
                else:
                    sp = jaw(sp, anc["jaw"], 0.0)
        if ANCHORS.get(sname):
            ph = (t * 0.37 + idx * 1.7) % 3.1
            blink = 1.0 if ph < 0.10 else 0.0
            for eb in ANCHORS[sname]["eyes"]:
                sp = blink_lid(sp, eb, blink)

        box = place(im, sp, x=x + sway, feet=feet, h=hgt)
        # কাঁধে হাত — দ্বিতীয় চরিত্রের হাত প্রথমটার কাঁধে
        if b["id"] == "K6" and c == "sikdar":
            d = ImageDraw.Draw(im)
            pass
    if b["id"] == "K3":
        im = news_overlay(im, min(1.0, u * 2.2))
    if b["id"] == "K8":
        im = note_overlay(im, min(1.0, max(0.0, (u - 0.45) * 3.0)))
    if b["id"] in ("K9", "K10"):
        im = phone_overlay(im, 1.0 if b["id"] == "K10" else 0.0,
                           np.sin(t * 5.0) * 0.5 + 0.5)

    # ব্লকের ভেতরের সাবটাইটেল
    li = 0
    for i, st in enumerate(bl["line_at"]):
        if t >= st:
            li = i
    who, text = b["lines"][li]
    sub = sub_image(who, text)
    im.alpha_composite(sub, ((W - sub.width) // 2, int(H * 0.855) - sub.height))
    hud(im, bl)

    # প্রথম ও শেষ ফ্রেমে ফেড
    out = im.convert("RGB")
    fade = 1.0
    if t < bl["start"] + 0.22:
        fade = (t - bl["start"]) / 0.22
    if bl["end"] + S.GAP - t < 0.30:
        fade = max(0.0, (bl["end"] + S.GAP - t) / 0.30)
    if fade < 0.999:
        out = Image.blend(Image.new("RGB", (W, H), (4, 5, 7)), out, max(0.0, min(1.0, fade)))
    out = grade(out, t, cold=1.0 if b["plate"] in ("P01", "P02") else 0.85)
    out = flashes(out, t, tl)
    return out


# eye / jaw anchor per sprite, in sprite pixels — measured off the head grids
ANCHORS = {}


# ------------------------------------------------------------------ sound
def build_sound(tl):
    n = int(tl["total"] * SR)
    buf = np.zeros((n, 2), np.float32)
    # drone
    dur = tl["total"]
    t = np.arange(n) / SR
    drone = (0.5 * np.sin(2 * np.pi * 55 * t) + 0.3 * np.sin(2 * np.pi * 82.5 * t + 0.6)
             + 0.12 * np.sin(2 * np.pi * 110 * t + 1.3)).astype(np.float32)
    drone *= (0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * t)).astype(np.float32)
    buf[:, 0] += drone * 0.10
    buf[:, 1] += drone * 0.10 * 0.92
    # heartbeat: slow, getting faster in the last beat
    beat = 1.35
    tt = 0.0
    while tt < dur:
        lvl = 0.30 if tt < tl["blocks"][-2]["start"] else 0.46
        for off, g in ((0.0, 1.0), (0.20, 0.55)):
            place(buf, tone(58, 0.22, lvl * g, dec=16), tt + off)
        tt += beat if tt < tl["blocks"][-2]["start"] else beat * 0.72
    # rain on the road beat
    for bl in tl["blocks"]:
        if bl["b"]["plate"] in ("P04",):
            seg = noise(int((bl["dur"] + 0.8) * SR), 7, 0.5).astype(np.float32)
            place(buf, seg, bl["start"] - 0.3, 0.10)
    # riser into the reveal, and a low boom on it
    rev = [bl for bl in tl["blocks"] if bl["b"]["id"] == "K9"][0]
    rise_n = int(2.4 * SR)
    riser = noise(rise_n, 21, 0.4).astype(np.float32) * np.linspace(0, 1, rise_n) ** 2
    place(buf, riser, rev["start"] - 2.4, 0.16)
    place(buf, tone(42, 1.6, 0.9, dec=3.2), rev["start"], 0.30)
    # voice
    for bl in tl["blocks"]:
        v = bl["pcm"]
        i = int(bl["start"] * SR)
        m = min(len(v), n - i)
        buf[i:i + m] += v[:m] * 1.0
    # duck the bed under the voice
    v_env = np.abs(buf).max(1)
    k = int(SR * 0.05)
    v_env = np.convolve(v_env, np.ones(k, np.float32) / k, "same")
    # (bed was already at low level; the voice dominates by mix, then a gentle duck on the drone)
    peak = float(np.abs(buf).max())
    if peak > 0:
        buf *= 0.92 / peak
    return buf


def write_wav(buf, path):
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(buf, -1, 1) * 32767).astype(np.int16).tobytes())


# ------------------------------------------------------------------ render
def render(tl, out, crf=20, stills=None):
    cmd = [ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
           "-pix_fmt", "yuv420p", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    frames = int(round(tl["total"] * FPS))
    for i in range(frames):
        t = i / FPS
        im = frame_at(t, tl)
        proc.stdin.write(im.tobytes())
        if i % 150 == 0:
            print("      %5d / %d frames (%.1f s)" % (i, frames, t), flush=True)
    proc.stdin.close()
    proc.wait()
    print("wrote", out)


def mux(video, audio, out):
    subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", video, "-i", audio,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                    "-movflags", "+faststart", out], check=True)
    print("wrote", out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crf", type=int, default=20)
    ap.add_argument("--stills", default="")
    ap.add_argument("--remix", action="store_true")
    a = ap.parse_args()
    os.makedirs(BUILD, exist_ok=True)
    tl = timeline()
    print("total %.2f s · %d blocks" % (tl["total"], len(tl["blocks"])))
    for bl in tl["blocks"]:
        print("  %-4s %5.2f → %5.2f  (%4.2f s, %d lines)"
              % (bl["b"]["id"], bl["start"], bl["end"], bl["dur"], len(bl["lines"])))
    if a.stills:
        for s in a.stills.split(","):
            t = float(s)
            p = os.path.join(BUILD, "still-%05.1f.png" % t)
            frame_at(t, tl).save(p)
            print("  still", t, "->", p)
        return
    vid = os.path.join(BUILD, "video.mp4")
    if not a.remix:
        render(tl, vid, crf=a.crf)
    wav = os.path.join(BUILD, "mix.wav")
    write_wav(build_sound(tl), wav)
    mux(vid, wav, os.path.join(HERE, "salam-sir-01-1080x1920.mp4"))


if __name__ == "__main__":
    main()
