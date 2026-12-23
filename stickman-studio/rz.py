"""rz.py — "এই ধাঁধাটির উত্তর ভুল হলেই মৃত্যু! (Part 1)" — প্রপ + শিট + ১০ s টেস্ট"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import bntext as B
import cel
from dd_film import BUILD, clamp, ff, vignette

W, H = 1080, 1920
FPS, SR = 24, 48000
INK = (18, 16, 18)
RED = (236, 46, 40)
GOLD = (255, 206, 64)
GREEN = (120, 240, 150)
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
WAV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "doomsday", "w")

cel.CHAR["aryan"] = dict(skin=(214, 170, 136), hair=(46, 38, 40), shirt=(72, 82, 96),
                         pant=(58, 66, 88), shoe=(38, 36, 46), style="short", hood=(64, 74, 88))


# ------------------------------------------------------------------ ঘর
_PL = {}


def plate(fn):
    if fn.__name__ not in _PL:
        _PL[fn.__name__] = fn().convert("RGB")
    return _PL[fn.__name__].copy().convert("RGBA")


def bg_cell():
    """কনক্রিটের বন্ধ ঘর: লোহার দরজা, পাইপ, সিলিং লাইট, ছড়ানো কাগজ।"""
    im = Image.new("RGB", (W, H), (26, 24, 28))
    d = ImageDraw.Draw(im)
    # দেয়াল
    for i in range(60):
        k = i / 60
        d.rectangle([0, i * 26, W, i * 26 + 28], fill=(int(30 + 16 * k), int(28 + 14 * k), int(32 + 14 * k)))
    rng = np.random.default_rng(6)
    for _ in range(26):                       # দাগ/ফাটল
        x0, y0 = rng.uniform(0, W), rng.uniform(60, 1300)
        d.line([(x0, y0), (x0 + rng.uniform(-40, 40), y0 + rng.uniform(40, 180))],
               fill=(22, 20, 24), width=int(rng.uniform(2, 6)))
    # কনক্রিট ব্লক-জোড়
    for gy in range(0, 1400, 240):
        d.line([(0, gy), (W, gy)], fill=(24, 22, 26), width=5)
    for gx in range(0, W, 300):
        d.line([(gx, 0), (gx, 1400)], fill=(24, 22, 26), width=5)
    # লোহার দরজা (বাঁয়ে)
    d.rectangle([40, 470, 350, 1400], fill=(58, 60, 66), outline=INK, width=10)
    d.rectangle([72, 500, 318, 1370], fill=(48, 50, 56), outline=(30, 32, 36), width=7)
    for by in range(540, 1360, 120):
        for bx in (96, 280):
            d.ellipse([bx - 11, by - 11, bx + 11, by + 11], fill=(86, 88, 94), outline=INK, width=3)
    d.rectangle([300, 860, 340, 960], fill=(96, 98, 104), outline=INK, width=5)   # হাতল
    # পাইপ
    d.line([(420, 0), (420, 300), (700, 300), (700, 140)], fill=(70, 66, 64), width=26)
    d.line([(420, 0), (420, 300), (700, 300), (700, 140)], fill=(52, 48, 46), width=12)
    # সিলিং লাইট
    d.polygon([(700, 0), (860, 0), (830, 120), (730, 120)], fill=(40, 40, 46), outline=INK, width=8)
    d.ellipse([742, 100, 818, 140], fill=(255, 236, 190), outline=INK, width=5)
    # মেঝে
    d.rectangle([0, 1400, W, H], fill=(34, 32, 34), outline=INK, width=10)
    for i in range(8):
        d.line([(0, 1440 + i * 66), (W, 1440 + i * 66)], fill=(30, 28, 30), width=4)
    # ছড়ানো কাগজ
    for (px, py, rot) in ((180, 1600, 14), (760, 1690, -20), (430, 1790, 8), (620, 1560, -6)):
        lay = Image.new("RGBA", (150, 190), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        dl.rectangle([8, 8, 142, 182], fill=(186, 180, 164, 255),
                     outline=(132, 126, 114, 255), width=4)
        for k in range(5):
            dl.line([(22, 40 + k * 26), (120, 40 + k * 26)], fill=(150, 144, 132, 255), width=3)
        lay = lay.rotate(rot, expand=False, resample=Image.BICUBIC)
        im.paste(lay, (px, py), lay)
    # আলোর পুল
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(glow).ellipse([380, 60, 1080, 1100], fill=(96, 84, 62))
    im = Image.blend(im, glow.filter(ImageFilter.GaussianBlur(150)), 0.42)
    return im


def timer_img(text, size=150, col=RED, glow=True, alpha=255):
    f = ImageFont.truetype(MONO, size)
    lay = Image.new("RGBA", (int(size * 0.62 * len(text)) + 40, int(size * 1.5)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.text((20, 10), text, font=f, fill=col + (alpha,))
    if glow:
        g = lay.filter(ImageFilter.GaussianBlur(size * 0.16))
        out = Image.new("RGBA", lay.size, (0, 0, 0, 0))
        out.alpha_composite(g)
        out.alpha_composite(g)
        out.alpha_composite(lay)
        return out
    return lay


def vault(im, cx, cy, s=1.0, dial=(2, 1, 3, 0), turn=0, glow=0.0, tremble=0.0, led=1.0):
    """লোহার ভল্ট-বাক্স: ৪টি ডায়াল (রোমান সংখ্যা + জ্যামিতিক চিহ্ন)।"""
    d = ImageDraw.Draw(im)
    w, h = 470 * s, 430 * s
    jx = math.sin(tremble * 31) * 4 * s if tremble else 0
    x0, y0 = cx - w / 2 + jx, cy - h / 2
    x1, y1 = x0 + w, y0 + h
    # ৩ডি মুখ
    im2 = ImageDraw.Draw(im)
    im2.polygon([(x0, y0), (x1, y0), (x1 - 26 * s, y0 - 40 * s), (x0 + 26 * s, y0 - 40 * s)],
                fill=(96, 100, 108), outline=INK, width=max(4, int(7 * s)))
    im2.polygon([(x1, y0), (x1, y1), (x1 - 26 * s, y1 - 30 * s), (x1 - 26 * s, y0 - 40 * s)],
                fill=(70, 74, 82), outline=INK, width=max(4, int(7 * s)))
    im2.rectangle([x0, y0, x1, y1], fill=(84, 88, 96), outline=INK, width=max(5, int(9 * s)))
    # রিভেট
    for rx in range(int(x0 + 26 * s), int(x1), int(74 * s)):
        for ry in (y0 + 24 * s, y1 - 24 * s):
            im2.ellipse([rx - 7 * s, ry - 7 * s, rx + 7 * s, ry + 7 * s],
                        fill=(120, 124, 132), outline=INK, width=3)
    # প্রাচীন খোদাই (ওপরের ফালি)
    rng = np.random.default_rng(19)
    for i in range(14):
        ex = x0 + 30 * s + i * ((w - 60 * s) / 14)
        for k in range(3):
            im2.line([(ex + rng.uniform(-5, 5) * s, y0 + (52 + k * 14) * s),
                      (ex + rng.uniform(6, 20) * s, y0 + (56 + k * 14) * s)],
                     fill=(38, 36, 40), width=max(2, int(3 * s)))
    # ৪টি ডায়াল
    positions = [(x0 + w * 0.28, y0 + h * 0.52), (x0 + w * 0.72, y0 + h * 0.52),
                 (x0 + w * 0.28, y0 + h * 0.80), (x0 + w * 0.72, y0 + h * 0.80)]
    numerals = ["IV", "IX", "XII", "III"]
    symbols = ["△", "◇", "◯", "✕"]
    r = 62 * s
    for i, (px, py) in enumerate(positions):
        im2.ellipse([px - r - 8 * s, py - r - 8 * s, px + r + 8 * s, py + r + 8 * s],
                    fill=(58, 60, 68), outline=INK, width=max(4, int(7 * s)))
        im2.ellipse([px - r, py - r, px + r, py + r], fill=(140, 136, 126),
                    outline=(40, 38, 42), width=max(3, int(5 * s)))
        ang = -90 + dial[i] * 30 + (turn * 90 if i == 0 else 0)
        for k in range(12):
            a = math.radians(-90 + k * 30)
            im2.line([(px + math.cos(a) * r * 0.72, py + math.sin(a) * r * 0.72),
                      (px + math.cos(a) * r * 0.94, py + math.sin(a) * r * 0.94)],
                     fill=(52, 48, 50), width=max(2, int(4 * s)))
        im2.line([(px, py), (px + math.cos(math.radians(ang)) * r * 0.7,
                             py + math.sin(math.radians(ang)) * r * 0.7)],
                 fill=(30, 28, 30), width=max(4, int(8 * s)))
        im2.ellipse([px - 10 * s, py - 10 * s, px + 10 * s, py + 10 * s], fill=(60, 58, 62))
        f = ImageFont.truetype(MONO, int(26 * s))
        im2.text((px - 24 * s, py + r * 0.55), numerals[i], font=f, fill=(46, 42, 42))
        fs = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", int(20 * s))
        im2.text((px + r * 0.55, py - r * 0.9), symbols[i], font=fs, fill=(60, 56, 56))
    # LED স্ট্রিপ + লক
    im2.rectangle([x0 + 120 * s, y1 - 52 * s, x1 - 120 * s, y1 - 34 * s],
                  fill=(int(30 + 190 * led), 26, 24), outline=INK, width=3)
    im2.rectangle([cx - 40 * s, y0 + h * 0.30, cx + 40 * s, y0 + h * 0.40],
                  fill=(64, 66, 74), outline=INK, width=4)
    if glow > 0.02:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).ellipse([cx - w * 0.62, cy - h * 0.62, cx + w * 0.62, cy + h * 0.62],
                                    fill=(255, 90, 60, int(120 * glow)))
        im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(60)))
    return im


def gas(im, t, k=1.0):
    """দেয়ালের ফাটল থেকে সবুজ বিষাক্ত ধোঁয়া।"""
    k = max(0.0, float(k))
    if k <= 0.03:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rng = np.random.default_rng(12)
    for i in range(9):
        base_y = 1350 - i * 40
        cx = 120 + i * 105
        rr = max(6.0, (150 + 90 * math.sin(t * 0.9 + i)) * k)
        oy = math.sin(t + i) * min(24.0, rr * 0.7)
        d.ellipse([cx - rr, base_y - rr * 0.9 + oy,
                   cx + rr, base_y + rr * 0.9], fill=(66, 210, 120, int(90 * k)))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(46)))
    return im


def red_wash(im, k=0.0):
    if k <= 0.01:
        return im
    rgb = im.convert("RGB")
    arr = np.asarray(rgb).astype(np.float32)
    arr[..., 0] = np.clip(arr[..., 0] * (1.0 + 0.85 * k) + 46 * k, 0, 255)
    arr[..., 1] = np.clip(arr[..., 1] * (1.0 - 0.62 * k), 0, 255)
    arr[..., 2] = np.clip(arr[..., 2] * (1.0 - 0.62 * k), 0, 255)
    out = Image.fromarray(arr.astype(np.uint8), "RGB").convert("RGBA")
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-200, 500, W + 200, 1900], fill=(190, 30, 24, int(90 * k)))
    return Image.alpha_composite(out, glow.filter(ImageFilter.GaussianBlur(120)))


# ------------------------------------------------------------------ শিট
STATES = [("স্বাভাবিক", dict(eyes=1.0, brow=0.0, mshape="closed", mouth=0.0)),
          ("মনোযোগী", dict(eyes=0.82, brow=0.55, mshape="closed", mouth=0.0, head_drop=6)),
          ("ঘাম/ভয়", dict(eyes=1.15, brow=-0.55, mshape="OO", mouth=0.18, sweat=0.85)),
          ("আতঙ্ক", dict(eyes=1.35, brow=-0.95, mshape="OO", mouth=0.85, sweat=1.0)),
          ("হতাশ", dict(eyes=0.55, brow=-0.30, mshape="OO", mouth=0.15, head_drop=14, sweat=0.5)),
          ("সংকল্প", dict(eyes=0.90, brow=0.85, mshape="AA", mouth=0.20, sweat=0.4))]


def sheet():
    tw = 300
    sw = 6 * tw + 40
    sh = Image.new("RGB", (sw, 150 + 2 * (tw + 90)), (232, 229, 222))
    d = ImageDraw.Draw(sh)
    B.draw(sh, (sw // 2, 24), "ধাঁধা পর্ব ১ — চরিত্র শিট", 54, (22, 20, 24), weight=800, anchor="ma")
    B.draw(sh, (sw // 2, 92), "আরিয়ান · cel-shaded · ৬ ফেস-স্টেট · হুডি + ঘাম", 30, (90, 84, 88),
           weight=700, anchor="ma")
    y = 150
    for c, (name, kw) in enumerate(STATES):
        lay = Image.new("RGBA", (700, 900), (206, 202, 196, 255))
        cel.draw(lay, cel.CHAR["aryan"], x=350, ground=880, scale=1.0, **kw)
        tile = lay.crop((190, 150, 510, 460)).resize((tw, tw))
        sh.paste(tile.convert("RGB"), (20 + c * tw, y))
        d.rectangle([20 + c * tw, y, 20 + c * tw + tw, y + tw], outline=(198, 194, 188))
        B.draw(sh, (20 + c * tw + tw // 2, y + tw + 6), name, 32, (36, 32, 38),
               weight=700, anchor="ma")
    # দ্বিতীয় সারি: পোজ
    y2 = y + tw + 90
    poses = [("কুঁকড়ে বসা", dict(crouch=1.0, arm_l=(34, 60), arm_r=(-28, 52), head_drop=8)),
             ("ডায়াল ঘোরানো", dict(crouch=0.62, arm_r=(-52, 18), fist_r=0.85, turn=0.22)),
             ("পিছিয়ে ঝাঁকুনি", dict(crouch=0.30, arm_l=(64, 44), arm_r=(52, 40),
                                    mouth=0.9, eyes=1.35, brow=-0.95, rot=-8))]
    for c, (name, kw) in enumerate(poses):
        lay = Image.new("RGBA", (700, 900), (206, 202, 196, 255))
        cel.draw(lay, cel.CHAR["aryan"], x=350, ground=880, scale=0.92, **kw)
        tile = lay.crop((160, 170, 540, 620)).resize((tw, tw))
        sh.paste(tile.convert("RGB"), (20 + c * tw, y2))
        d.rectangle([20 + c * tw, y2, 20 + c * tw + tw, y2 + tw], outline=(198, 194, 188))
        B.draw(sh, (20 + c * tw + tw // 2, y2 + tw + 6), name, 30, (36, 32, 38),
               weight=700, anchor="ma")
    # বাক্সের স্কেচ
    lay = Image.new("RGBA", (300, 300), (206, 202, 196, 255))
    vault(lay, 150, 150, s=0.52, dial=(2, 1, 3, 0))
    sh.paste(lay.convert("RGB"), (20 + 3 * tw, y2))
    d.rectangle([20 + 3 * tw, y2, 20 + 3 * tw + 300, y2 + 300], outline=(198, 194, 188))
    B.draw(sh, (20 + 3 * tw + 150, y2 + 306), "লোহার ভল্ট (৪ ডায়াল)", 28, (36, 32, 38),
           weight=700, anchor="ma")
    sh.save(os.path.join(BUILD, "rz-sheet.png"))
    print("sheet ok", sh.size)


# ------------------------------------------------------------------ ১০ s টেস্ট
DUR = 10.0
NFR = int(DUR * FPS)


def load(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def frame(t):
    im = plate(bg_cell)
    # ক্যামেরা: ওয়াইড → পুশ
    z = 1.0 + 0.26 * clamp((t - 0.4) / 4.6)
    # বাক্স
    click = clamp((t - 6.1) / 0.12)
    tremble = 1.0 if 6.1 < t < 6.6 else 0.0
    led = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * 4.0))
    im = vault(im, 690, 1300, s=1.18, dial=(2, 1, 3, 0), turn=clamp((t - 5.2) / 0.8),
               glow=click, tremble=tremble, led=1.2 if click > 0.5 else led)
    # আরিয়ান: বাঁয়ে কুঁকড়ে, ডায়াল ঘোরায়, তারপর ঝাঁকুনি
    jerk = clamp((t - 6.2) / 0.35)
    cr = 1.0 - 0.24 * jerk
    im = cel.draw(im, cel.CHAR["aryan"], x=280 - 26 * jerk, ground=1720, scale=1.02,
                  crouch=cr, tilt=0.10 - 0.22 * jerk, turn=0.22 - 0.16 * jerk,
                  eyes=1.0 + 0.35 * jerk, brow=0.45 - 1.3 * jerk,
                  mouth=0.12 + 0.75 * jerk, mshape="OO" if jerk > 0.4 else "closed",
                  sweat=0.35 + 0.6 * jerk, sweat_ph=t * 1.3,
                  arm_l=(26 + 34 * jerk, 46 + 20 * jerk),
                  arm_r=(-46 + 30 * jerk, 24 + 30 * jerk),
                  fist_r=0.9 - 0.4 * jerk, breath=0.5 + 0.5 * math.sin(t * 2.1))
    # টাইমার
    secs = 3600 if t < 6.3 else 3599
    txt = f"{secs // 60:02d}:{secs % 60:02d}"
    tim = timer_img(txt, 190, RED if click > 0.4 else (255, 116, 74),
                    alpha=255 if (t % 1.0) > 0.12 else 130)
    im.alpha_composite(tim, (W // 2 - tim.size[0] // 2, 560))
    # লাল আলো + গ্যাস
    im = red_wash(im, click * (0.55 + 0.25 * math.sin(t * 12)))
    if click > 0.6:
        im = gas(im, t, 0.85 * click)
    im = im.convert("RGB")
    # ক্যামেরা
    cw, chh = int(W / z), int(H / z)
    cx = min(max(620, cw // 2), W - cw // 2)
    cy = min(max(1120, chh // 2), H - chh // 2)
    box = (cx - cw // 2, cy - chh // 2, cx + cw // 2, cy + chh // 2)
    im = im.crop(box).resize((W, H), Image.LANCZOS)
    im = vignette(im, 0.7)
    a = 0.0
    if t < 0.45:
        a = 1 - t / 0.45
    if t > DUR - 0.4:
        a = max(a, (t - (DUR - 0.4)) / 0.4)
    if a > 0.001:
        im = Image.blend(im.convert("RGB"), Image.new("RGB", im.size, (0, 0, 0)), clamp(a))
    return im


def audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(4)
    mix = np.zeros(n, np.float32)
    # টিক
    for i in range(int(DUR * 2)):
        at = i * 0.5
        ln = int(0.06 * SR)
        x = np.arange(ln) / SR
        tick = np.sin(2 * np.pi * 2400 * x) * np.exp(-x * 90) * (0.32 if i % 2 else 0.5)
        j = int(at * SR)
        mix[j:j + ln] += tick.astype(np.float32)
    # ইরি ড্রোন
    mix += (0.10 * np.sin(2 * np.pi * 52 * t) + 0.06 * np.sin(2 * np.pi * 78 * t)
            + 0.03 * np.sin(2 * np.pi * 117 * t)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(600) / 600, mode="same") * 0.25).astype(np.float32)
    # ক্লিক
    ln = int(0.25 * SR)
    x = np.arange(ln) / SR
    cl = (np.sin(2 * np.pi * 1300 * x) * np.exp(-x * 55) * 0.7
          + rng.standard_normal(ln) * np.exp(-x * 120) * 0.3)
    j = int(6.1 * SR)
    mix[j:j + ln] += cl.astype(np.float32)
    # অ্যালার্ম (ক্লিকের পর)
    seg = clamp(0)  # noqa
    a0 = 6.2
    idx = int(a0 * SR)
    tt = t[idx:] - a0
    al = (0.16 * np.sin(2 * np.pi * (700 + 200 * np.sin(2 * np.pi * 1.6 * tt)) * tt)
          * np.clip(tt * 6, 0, 1) * np.exp(-tt * 0.5))[:len(tt)]
    mix[idx:] += al.astype(np.float32)
    # VO r5
    vo = load(os.path.join(WAV, "r5.wav"))
    j = int(6.5 * SR)
    m = min(len(vo), n - j)
    mix[j:j + m] += vo[:m] * 2.2
    mix = np.tanh(mix * 1.2)
    mix /= (float(np.abs(mix).max()) or 1.0) / 0.92
    p = os.path.join(BUILD, "rz-test.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def render_test():
    wav = audio()
    vid = os.path.join(BUILD, "_rz.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    for f in range(NFR):
        pr.stdin.write(frame(f / FPS).convert("RGB").tobytes())
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "rz-test.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("test rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "sheet"
    if cmd == "sheet":
        sheet()
    elif cmd == "test":
        render_test()
