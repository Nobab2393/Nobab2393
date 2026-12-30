"""dd2.py — "DOOMSDAY: GROUND ZERO" ট্রেইলার: চরিত্র-শিট + ৯ s অ্যাক্টিং টেস্ট।

    python3 dd2.py sheet     # build/dd2-cast.png  (৩ চরিত্র × ৬ ফেস-স্টেট)
    python3 dd2.py test      # build/dd2-test.mp4   (৯ s, ডুমের প্রবেশ + থান্ডারের প্রতিক্রিয়া)
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import bntext as B
import cel
import dd_film as F
from dd_film import (BUILD, FPS, GOLD, INK, SR, cam, clamp, fade, ff, vignette, dust)

W, H = 1080, 1920
GREEN = (150, 255, 176)
BLOOD = (150, 34, 34)

cel.CHAR.update({
    "thunder": dict(skin=(238, 206, 170), hair=(226, 196, 120), shirt=(150, 158, 172),
                    pant=(70, 78, 96), shoe=(58, 54, 62), style="long", cape=(178, 52, 48),
                    beard=(226, 196, 120)),
    "web": dict(skin=(196, 54, 58), hair=(176, 46, 52), shirt=(176, 46, 52),
                pant=(58, 66, 110), shoe=(38, 36, 48), style="short", face_mode="web"),
    "doom": dict(skin=(150, 156, 162), hair=(58, 96, 68), shirt=(120, 132, 124),
                 pant=(72, 86, 78), shoe=(52, 58, 56), style="short",
                 face_mode="metal", cape=(62, 104, 74)),
})


# ------------------------------------------------------------------ প্লেট
def bg_mist():
    """সবুজ কুয়াশা, ভাঙা রাস্তা, দূরের ধ্বংসস্তূপ।"""
    im = Image.new("RGB", (W, H), (18, 30, 26))
    d = ImageDraw.Draw(im)
    for i in range(9):
        d.rectangle([0, i * 210, W, (i + 1) * 210],
                    fill=(16 + i * 3, 28 + i * 4, 24 + i * 3))
    # দূরের ভাঙা বাড়ি
    rng = np.random.default_rng(4)
    x = -60
    while x < W + 40:
        bw = int(rng.integers(110, 210))
        bh = int(rng.integers(320, 720))
        d.rectangle([x, 1180 - bh, x + bw, 1180], fill=(26, 40, 34), outline=(12, 18, 16), width=6)
        for wy in range(1180 - bh + 40, 1140, 84):
            for wx in range(x + 18, x + bw - 24, 56):
                if rng.random() > 0.45:
                    d.rectangle([wx, wy, wx + 26, wy + 34], fill=(64, 128, 96))
        x += bw + int(rng.integers(10, 40))
    # রাস্তা + ধ্বংসাবশেষ
    d.polygon([(0, 1180), (W, 1180), (W, H), (0, H)], fill=(30, 34, 32), outline=INK, width=8)
    for i in range(5):
        d.line([(0, 1300 + i * 130), (W, 1300 + i * 130)], fill=(38, 44, 40), width=5)
    for (px, py, pw) in ((120, 1420, 200), (700, 1560, 260), (420, 1700, 300)):
        d.polygon([(px, py), (px + pw * 0.5, py - 60), (px + pw, py + 20),
                   (px + pw * 0.8, py + 90), (px + pw * 0.2, py + 80)],
                  fill=(44, 50, 46), outline=INK, width=6)
    # কুয়াশা
    fog = Image.new("RGB", (W, H), (0, 0, 0))
    fd = ImageDraw.Draw(fog)
    for i in range(6):
        fd.ellipse([-200 + i * 60, 900 + i * 120, W + 200, 1500 + i * 90], fill=(26, 70, 48))
    im = Image.blend(im, fog.filter(ImageFilter.GaussianBlur(90)), 0.55)
    return im


def bg_alley():
    """পুরান ঢাকার সরু গলি: ইটের দেয়াল ওপরে, নিচে ভাঙা মেঝে, রক্ত।"""
    im = Image.new("RGB", (W, H), (34, 26, 24))
    d = ImageDraw.Draw(im)
    WALL = 880
    d.rectangle([0, 0, W, WALL], fill=(48, 35, 31))
    for ry in range(-56, WALL, 56):                      # ইটের বন্ধন
        for rx in range(-40, W, 118):
            off = 58 if (ry // 56) % 2 else 0
            d.rectangle([rx + off, ry, rx + off + 108, ry + 48],
                        fill=(60, 43, 37), outline=(30, 22, 20), width=4)
    d.line([(830, 60), (770, 420), (800, 640), (735, 880)], fill=(22, 16, 14), width=9)
    fire = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(fire).ellipse([-220, 380, 430, 1000], fill=(198, 96, 36))
    im = Image.blend(im, fire.filter(ImageFilter.GaussianBlur(120)), 0.5)
    d = ImageDraw.Draw(im)
    for i in range(4):                                    # তার
        pts = [(0, 120 + i * 80)] + [(x, 120 + i * 80 + 66 * math.sin(x / 230 + i))
                                     for x in range(0, W + 1, 120)]
        d.line(pts, fill=(16, 14, 14), width=5)
    # মেঝে
    d.rectangle([0, WALL, W, H], fill=(42, 36, 34), outline=INK, width=8)
    for i in range(7):
        d.line([(0, WALL + 20 + i * 150), (W, WALL + 20 + i * 150)], fill=(48, 42, 39), width=4)
    # রক্তের পুকুর
    se = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(se).ellipse([190, 1290, 830, 1480], fill=(124, 28, 30, 225))
    im = Image.alpha_composite(im.convert("RGBA"), se.filter(ImageFilter.GaussianBlur(4))).convert("RGB")
    d = ImageDraw.Draw(im)
    rng2 = np.random.default_rng(13)
    for _ in range(20):                                   # ইটের টুকরো
        px, py = rng2.uniform(0, W), rng2.uniform(WALL + 20, 1900)
        w2 = rng2.uniform(26, 96)
        d.polygon([(px, py), (px + w2, py + w2 * 0.42), (px + w2 * 0.35, py + w2 * 0.8)],
                  fill=(60, 48, 44), outline=(26, 20, 18), width=5)
    d.ellipse([770, 1660, 950, 1840], outline=(30, 26, 24), width=18)   # ভাঙা চাকা
    d.ellipse([810, 1700, 910, 1800], outline=(42, 36, 32), width=8)
    for (px, py, s2) in ((120, 1560, 70), (930, 1500, 54), (400, 1800, 44)):
        d.polygon([(px, py), (px + s2, py + s2 * 0.5), (px + s2 * 0.4, py + s2)],
                  fill=(54, 48, 44), outline=INK, width=5)
    return im


# ------------------------------------------------------------------ শিট
STATES = [
    ("স্বাভাবিক", dict(eyes=1.0, brow=0.0, mshape="closed", mouth=0.0)),
    ("খুশি", dict(eyes=0.85, brow=0.30, mshape="EE", mouth=0.45)),
    ("রাগ", dict(eyes=0.60, brow=0.95, mshape="AA", mouth=0.35)),
    ("দুঃখ", dict(eyes=0.60, brow=-0.35, mshape="OO", mouth=0.22, tilt=0.14, head_drop=8)),
    ("শক", dict(eyes=1.30, brow=-0.85, mshape="OO", mouth=0.95)),
    ("ভাবছে", dict(eyes=0.55, brow=0.22, mshape="closed", mouth=0.0, tilt=-0.16, turn=0.30)),
]


def head_tile(key, kw, size=310):
    lay = Image.new("RGBA", (700, 900), (206, 202, 196, 255))
    cel.draw(lay, cel.CHAR[key], x=350, ground=880, scale=1.0, **kw)
    hx, hy = 350, 880 - 602
    return lay.crop((hx - size // 2, hy - size // 2, hx + size // 2, hy + size // 2))


def sheet():
    tw, cols = 300, 6
    sw = cols * tw + 40
    sh = Image.new("RGB", (sw, 40 + len(STATES) * 0 + 3 * (tw + 96) + 140), (236, 233, 226))
    d = ImageDraw.Draw(sh)
    B.draw(sh, (sw // 2, 26), "DOOMSDAY: GROUND ZERO — চরিত্র শিট", 52, (24, 22, 26),
           weight=800, anchor="ma")
    B.draw(sh, (sw // 2, 92), "cel-shaded · homage ডিজাইন · কোনো লোগো নেই · প্রতি সারিতে ৬টি ফেস-স্টেট",
           30, (90, 84, 90), weight=700, anchor="ma")
    names = [("thunder", "থান্ডার (হাতুড়ি-দেবতা)"), ("web", "ওয়েব (জাল-নায়ক)"),
             ("doom", "ডুম (ধাতব মুখোশ)")]
    y0 = 150
    for r, (key, label) in enumerate(names):
        for c, (sname, kw) in enumerate(STATES):
            tile = head_tile(key, kw, tw)
            sh.paste(tile.convert("RGB"), (20 + c * tw, y0 + r * (tw + 96)))
            d.rectangle([20 + c * tw, y0 + r * (tw + 96), 20 + c * tw + tw, y0 + r * (tw + 96) + tw],
                        outline=(200, 196, 190))
            B.draw(sh, (20 + c * tw + tw // 2, y0 + r * (tw + 96) + tw + 4), sname, 30,
                   (40, 36, 42), weight=700, anchor="ma")
        B.draw(sh, (20, y0 + r * (tw + 96) + tw + 40), label, 34, (24, 22, 26),
               weight=800, anchor="la")
    sh.save(os.path.join(BUILD, "dd2-cast.png"))
    print("sheet ok", sh.size)


# ------------------------------------------------------------------ টেস্ট
DUR = 9.0
T1_AT = 6.55
T1 = F.load(os.path.join(os.path.dirname(F.wav_path("x")), "t1.wav"))
T1_SEGS = F.segs(T1)


def mouth_t1(t):
    for (a, b, amp, _m) in T1_SEGS:
        if T1_AT + a - 0.05 <= t <= T1_AT + b + 0.06:
            u = (t - T1_AT - a) / max(0.05, b - a)
            env = 0.35 + 1.6 * (u if u < 0.3 else max(0.0, 1 - (u - 0.3) / 0.7))
            return min(1.0, (0.35 + 1.25 * amp) * min(1.15, env)), "AA"
    return 0.0, "closed"

NFR = int(DUR * FPS)


def frame(t):
    if t < 5.4:
        im = F.plate(bg_mist)
        dust(im, t, n=34, seed=21, region=(0, 600, 1080, 1800), alpha=60, col=(150, 255, 190))
        walk = clamp((t - 0.2) / 3.4)
        step = math.sin(t * 3.4) * (0.5 if 0.4 < t < 3.9 else 0.0)
        look = clamp((t - 4.0) / 1.1)
        glow = 0.5 + 0.5 * math.sin(t * 1.6) + 0.9 * look
        cel.draw(im, cel.CHAR["doom"], x=540 + 60 * walk, ground=1620 - 120 * walk,
                 scale=0.95 + 0.42 * walk, sway=5 * math.sin(t * 0.9),
                 breath=0.5 + 0.5 * math.sin(t * 1.5), step=step,
                 tilt=-0.10 * look, turn=0.35 * look, eyes=1.0,
                 arm_l=(10 + 6 * look, 8), arm_r=(-8 - 4 * look, 10),
                 fist_l=0.65, fist_r=0.5)
        if glow > 0.2:
            g = Image.new("RGBA", im.size, (0, 0, 0, 0))
            gd = ImageDraw.Draw(g)
            gd.ellipse([470, 880, 640, 1010], fill=GREEN + (int(40 * min(1.6, glow)),))
            im.alpha_composite(g.filter(ImageFilter.GaussianBlur(34)))
        im = cam(im, 1.0 + 0.05 * clamp(t / 5.4), 540, 1300)
        return do_fade(im, t, 0.35)

    t2 = t - 5.4
    im = F.plate(bg_alley)
    dust(im, t, n=26, seed=22, region=(0, 1000, 1080, 1800), alpha=44, col=(255, 200, 170))
    # থান্ডার পড়ে আছে → জেগে ওঠে
    rise = clamp((t2 - 0.5) / 2.0)
    rot = -78 + 17 * rise
    ey = 0.35 + 0.95 * clamp((t2 - 1.2) / 1.2)
    mout = 0.0 if t2 < 2.3 else 0.55 * math.sin(clamp((t2 - 2.3) / 0.9) * math.pi)
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([150, 1490, 700, 1580], fill=(0, 0, 0, 90))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(22)))
    mt, ms = mouth_t1(t)
    if mt <= 0:
        mt, ms = mout, "AA"
    cel.draw(im, cel.CHAR["thunder"], x=300, ground=1520, scale=0.98, rot=rot,
             sway=4 * math.sin(t * 1.1), breath=0.5 + 0.5 * math.sin(t * 1.9),
             eyes=ey, brow=-0.75 if t2 > 1.4 else 0.1, tilt=0.1, turn=0.25,
             mouth=mt, mshape=ms,
             arm_l=(20 + 66 * rise, 34), arm_r=(-16 + 42 * rise, 44),
             fist_l=0.7 - 0.45 * rise, fist_r=0.8 - 0.55 * rise)
    # ঝুলে থাকা ওয়েব (রাস্তায় পড়ে)
    cel.draw(im, cel.CHAR["web"], x=735, ground=1500, scale=0.60, rot=-84,
             eyes=0.05, brow=0.0, arm_l=(-40, 20), arm_r=(30, -20))
    im = cam(im, 1.06, 540, 1380)
    return do_fade(im, t, 0.35)


def do_fade(im, t, dur):
    im = im.convert("RGB")
    a = 0.0
    if t < dur:
        a = 1 - t / dur
    if t > DUR - 0.35:
        a = max(a, (t - (DUR - 0.35)) / 0.35)
    return vignette(fade(im, a))


def audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(7)
    # সাইরেন
    sr_ = (0.10 * np.sin(2 * np.pi * (420 + 180 * np.sin(2 * np.pi * 0.35 * t)) * t)
           * (0.55 + 0.45 * np.sin(2 * np.pi * 0.25 * t)))
    # লো ড্রোন
    drone = (0.16 * np.sin(2 * np.pi * 41 * t) + 0.10 * np.sin(2 * np.pi * 61.5 * t)
             + 0.06 * np.sin(2 * np.pi * 82 * t))
    # বাতাস
    wind = np.convolve(rng.standard_normal(n), np.ones(400) / 400, mode="same") * 0.5
    mix = (sr_ + drone + wind).astype(np.float32)
    # ধাতব পদক্ষেপ
    for at in (0.9, 2.1, 3.3):
        ln = int(0.28 * SR)
        xx = np.arange(ln) / SR
        thud = (np.sin(2 * np.pi * 74 * xx) * np.exp(-xx * 16) * 0.55
                + rng.standard_normal(ln) * np.exp(-xx * 30) * 0.22)
        i = int(at * SR)
        mix[i:i + ln] += thud.astype(np.float32)
    # থান্ডারের আঘাত + কসমিক বিস্ফোরণ
    for at, g in ((5.4, 1.0), (8.0, 0.8)):
        ln = int(1.8 * SR)
        xx = np.arange(ln) / SR
        boom = (np.sin(2 * np.pi * 46 * np.exp(-xx * 1.4) * xx) * np.exp(-xx * 2.2) * 0.8
                + rng.standard_normal(ln) * np.exp(-xx * 8) * 0.18)
        i = int(at * SR)
        m = min(ln, n - i)
        mix[i:i + m] += boom.astype(np.float32)[:m] * g
    i = int(T1_AT * SR)
    m = min(len(T1), n - i)
    if m > 0:
        mix[i:i + m] += T1[:m] * 1.5
    mix = np.tanh(mix * 1.1) * 0.9
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.92
    p = os.path.join(BUILD, "dd2-test.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def render_test():
    wav = audio()
    vid = os.path.join(BUILD, "_dd2.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "1080x1920", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
                           "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", vid],
                          stdin=subprocess.PIPE)
    for f in range(NFR):
        pr.stdin.write(frame(f / FPS).tobytes())
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "dd2-test.mp4")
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
