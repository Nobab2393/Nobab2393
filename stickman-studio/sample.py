"""sample — মাস্টার প্রম্পটের ধাপ ১+২ একসাথে: চরিত্র-শিট + ৮.৫ সেকেন্ডের অ্যাক্টিং স্যাম্পল।

    python3 sample.py --sheet     # build/sample-sheet.png (৩ চরিত্র × ৬ ফেস-স্টেট)
    python3 sample.py             # build/sample-motion.mp4 (অভিনয়: হাঁটা → পলক → শক → লাইন → থিতিয়ে যাওয়া)

কণ্ঠ: সিরিজের রেকর্ড করা ক্লিপ (voice-67 শক-লাইন, voice-66 মূল লাইন), লাইন-ধরে ঠোঁট।
"""

import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "salam-sir-puppet"))

import sk  # noqa: E402
import vo  # noqa: E402

BUILD = os.path.join(HERE, "build")
W, H, FPS = sk.W, sk.H, sk.FPS
GROUND = 1500
DUR = 8.6

# কাস্টম স্যাম্পল-কাস্ট (মাস্টার প্রম্পটের নিয়ম: হিরো নীল · ভিলেন লাল · বন্ধু সবুজ)
CAST = {
    "hero": dict(name="হিরো", col=(78, 158, 255), cap=True, skin=(196, 206, 224)),
    "villain": dict(name="ভিলেন", col=(232, 74, 64), cap=False, skin=(206, 190, 178)),
    "friend": dict(name="বন্ধু", col=(92, 206, 132), cap=True, skin=(198, 192, 176)),
}

SHOCK_KEY, SHOCK_AT = "back_0", 2.72      # “কবির না… আরিফ?”  (voice-67)
LINE_KEY, LINE_AT = "mirror_0", 4.62      # “প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।” (voice-66)
SHOCK_TXT = "“কবির না… আরিফ?”"
LINE_TXT = "প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।"


def ease(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


def clamp(v, a=0.0, b=1.0):
    return a if v < a else (b if v > b else v)


def damped(t, amp, freq=2.2, decay=5.5):
    return amp * math.exp(-decay * t) * math.cos(2 * math.pi * freq * t)


def subtitle(im, text, col, label, alpha):
    if alpha <= 0.02:
        return
    size = 50
    s = sk.B().image(text, size, (250, 246, 238, 255))
    if s.width > 960:
        size = int(size * 960 / s.width)
        s = sk.B().image(text, size, (250, 246, 238, 255))
    x, y = (W - s.width) // 2, 1640
    d = ImageDraw.Draw(im)
    for i in range(320):
        d.line([(0, H - 320 + i), (W, H - 320 + i)],
               fill=(2, 4, 8, int(150 * alpha * (i / 320) ** 1.5)))
    sh = sk.B().image(text, size, (0, 0, 0, int(205 * alpha)))
    for dx, dy in ((2, 3), (-2, 3), (2, -3), (-2, -3)):
        im.alpha_composite(sh, (x + dx, y + dy))
    if alpha < 1:
        s = s.copy()
        s.putalpha(s.split()[-1].point(lambda v: int(v * alpha)))
    im.alpha_composite(s, (x, y))
    lab = sk.B().image(label, 23, tuple(col) + (int(232 * alpha),))
    im.alpha_composite(lab, (x, y - 34))
    d.rectangle([x - 29, y + 8, x - 25, y + 50], fill=tuple(col) + (int(255 * alpha),))


def env_at(env, t0, tl, fps=FPS):
    k = int((tl - t0) * fps)
    return float(env[k]) if 0 <= k < len(env) else 0.0


def frame(tl, env_shock, env_line):
    layers = sk.room_layers(tl, ground_y=GROUND)
    p = sk.pose(x=-150, turn=0.2, lean=4.0, mood=0.05)

    # ১) হেঁটে ঢোকা (0 → 2.15 সে)
    walk_dur = 2.15
    if tl < walk_dur:
        u = tl / walk_dur
        x = -150 + (560 + 150) * ease(u)
        stride_px = 2 * 202 * math.sin(math.radians(19))
        p = sk.walk((x + 150) / (2 * stride_px), stride=1.0)
        p["x"] = x
        p["eyes"] = 1.0 - sk.blink_at(tl, 1.1) * 0.9
    else:
        st = tl - walk_dur
        p["x"] = 560
        p["lean"] = 4.0 + damped(st, 3.6, 2.0, 5.0)
        p["bob"] = -damped(st, 6.0, 2.4, 5.5)
        p["la_u"] = 6 + 8 * math.exp(-4 * st) * math.cos(9 * st)
        p["eyes"] = 1.0 - sk.blink_at(tl, 2.4) * 0.95

    # ২) শ্বাস সবসময়
    p = sk.add(p, dict(lean=0.8 * math.sin(2 * math.pi * 0.30 * tl),
                       bob=-2.0 * math.sin(2 * math.pi * 0.30 * tl),
                       head=0.5 * math.sin(2 * math.pi * 0.22 * tl + 0.8)))

    # ৩) পেছন থেকে “কবির না… আরিফ?” — শক
    sh = tl - SHOCK_AT
    if sh > 0:
        k = math.exp(-2.4 * sh) if sh < 1.4 else 0.0
        hit = float(np.sin(math.pi * clamp(sh / 0.42))) if sh < 0.42 else 0.0
        p["brow"] = 1.0 * hit
        p["eyes"] = 1.0
        p["head"] = p["head"] - 5.0 * hit - 1.2 * k
        p["lean"] = p["lean"] - 3.5 * hit
        p["la_u"] = p["la_u"] + 16 * hit
        p["la_f"] = 18 + 20 * hit
        p["ra_f"] = 14 + 16 * hit
        p["mood"] = -0.15
        p["x"] = 560 + 26 * ease(clamp(sh / 0.55))     # এক ছোট ধাপ পেছনে
        p["turn"] = 0.2 + 0.35 * ease(clamp(sh / 0.7))
        if sh > 1.1:
            p["eyes"] = 1.0 - sk.blink_at(tl, 6.3) * 0.95

    # ৪) লাইন বলা (লিপ-সিঙ্ক + একটা জেসচার)
    ln = tl - LINE_AT
    if 0 <= ln <= len(env_line) / FPS:
        m = env_at(env_line, LINE_AT, tl)
        p["mouth"] = min(1.0, m * 1.4)
        p["nod"] = 0.28 * m
        p["head"] = p["head"] + 1.4 * m
        beat = math.sin(2 * math.pi * 0.85 * ln)
        p["ra_u"] = -8 - 30 * m
        p["ra_f"] = 26 + 22 * m
        p["la_u"] = 8 + 10 * beat * m
        p["brow"] = -0.25 * m
        p["mood"] = 0.05
        p["turn"] = 0.6 * clamp(ln / 0.4)
    elif ln > 0.0:
        # সেটেল: হাত নামে, একটু পরে মাথাও
        u = ease(clamp((ln - len(env_line) / FPS) / 1.2))
        p["ra_u"] = 4 + 10 * (1 - u)
        p["turn"] = 0.6 - 0.35 * u
        p["mood"] = -0.05
        p["eyes"] = 1.0 - sk.blink_at(tl, 9.7) * 0.95

    cam = dict(zoom=1.04 + 0.05 * ease(tl / DUR))
    im = sk.compose(layers, [sk.fig_at(p, CAST["hero"], ground=GROUND, scale=1.62)], cam=cam)
    im = sk.grade(im, cold=0.85, contrast=1.04, sat=0.92)
    im = sk.vignette(im, 0.38)
    im = sk.grain(im, seed=int(tl * 24) + 3, amount=3.4).convert("RGBA")

    if SHOCK_AT - 0.1 <= tl <= SHOCK_AT + 1.25:
        a = min(1.0, (tl - SHOCK_AT + 0.1) / 0.18)
        b = min(1.0, (SHOCK_AT + 1.25 - tl) / 0.22)
        subtitle(im, SHOCK_TXT, CAST["villain"]["col"], "ভিলেন", max(0.0, min(a, b)))
    if LINE_AT - 0.12 <= tl <= LINE_AT + len(env_line) / FPS + 0.35:
        a = min(1.0, (tl - LINE_AT + 0.12) / 0.2)
        b = min(1.0, (LINE_AT + len(env_line) / FPS + 0.35 - tl) / 0.22)
        subtitle(im, LINE_TXT, CAST["hero"]["col"], "হিরো", max(0.0, min(a, b)))
    return im.convert("RGB")


def audio(out):
    sr = 44100
    n = int(DUR * sr)
    t = np.arange(n) / sr
    bed = 0.018 * np.sin(2 * np.pi * 52 * t) + 0.008 * np.sin(2 * np.pi * 104 * t + 0.7)
    rng = np.random.default_rng(5)
    bed = bed + rng.normal(0, 0.0020, n).astype(np.float32)
    mixd = bed.astype(np.float32)
    for key, at, gain in ((SHOCK_KEY, SHOCK_AT, 0.95), (LINE_KEY, LINE_AT, 0.95)):
        a = vo.pcm(key, sr)
        i0 = int(at * sr)
        seg = a[:max(0, n - i0)]
        mixd[i0:i0 + len(seg)] += seg * gain
    mixd = np.tanh(mixd * 1.1) * 0.94
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(mixd, -1, 1) * 32767).astype(np.int16).tobytes())
    return out


def sheet():
    SW, SH = 1440, 1800
    im = Image.new("RGBA", (SW, SH), (9, 11, 16, 255))
    d = ImageDraw.Draw(im)
    for i in range(SH):
        u = i / SH
        d.line([(0, i), (SW, i)], fill=(int(10 + 8 * (1 - u)), int(12 + 10 * (1 - u)),
                                        int(18 + 14 * (1 - u)), 255))
    gl = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([-200, -420, 880, 520], fill=(110, 160, 225, 40))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(150)))

    def txt(s, size, xy, col=(236, 240, 248)):
        t = sk.B().image(s, size, tuple(col) + (255,))
        im.alpha_composite(t, (int(xy[0]), int(xy[1])))

    txt("সিনেমাটিক স্টিকম্যান", 66, (70, 46))
    txt("চরিত্র-শিট · রঙ ও ফেস-স্টেট · 24 fps · 9:16", 32, (74, 128), (150, 168, 186))

    faces = [("স্বাভাবিক", dict()), ("পলক", dict(eyes=0.0)),
             ("খুশি", dict(mood=0.9, mouth=0.18)),
             ("রাগ", dict(brow=-0.9, mood=-0.8, mouth=0.14)),
             ("দুঃখ", dict(mood=-0.9, brow=0.35, eyes=0.55)),
             ("শক", dict(brow=1.0, mouth=0.9, eyes=1.0))]

    for i, (key, ch) in enumerate(CAST.items()):
        top = 200 + i * 400
        col = tuple(ch["col"])
        d.rounded_rectangle([70, top, SW - 70, top + 360], 20, fill=(14, 17, 23, 255),
                            outline=(34, 42, 56, 255), width=2)
        d.rounded_rectangle([70, top, 82, top + 360], 6, fill=col + (255,))
        p = sk.add(sk.pose(x=300, turn=0.1), dict(la_u=10, la_f=22, ra_u=-8, ra_f=14))
        lay, mask, feet = sk.figure(p, ch, ground=1400, scale=0.92)
        bb = lay.getbbox()
        fig = lay.crop((max(0, bb[0] - 6), max(0, bb[1] - 6), bb[2] + 6, bb[3] + 6))
        fh = min(fig.height, 300)
        fig = fig.resize((int(fig.width * fh / fig.height), fh), Image.LANCZOS)
        im.alpha_composite(fig, (140, top + 34))
        txt(ch["name"], 44, (140 + fig.width + 34, top + 34), col)
        txt("#%02X%02X%02X" % col, 24, (140 + fig.width + 36, top + 96), (150, 168, 186))
        fx = 140 + fig.width + 330
        for j, (label, kw) in enumerate(faces):
            tile = sk.face_tile(104, ch, **kw)
            im.alpha_composite(tile, (fx + j * 116, top + 168))
            lab = sk.B().image(label, 19, (150, 168, 186, 255))
            im.alpha_composite(lab, (fx + j * 116 + (104 - lab.width) // 2, top + 280))

    txt("হাঁটার সাইকেল · CONTACT · DOWN · PASSING · UP · পা প্ল্যান্ট, skating নেই", 26,
        (74, SH - 380), (150, 168, 186))
    for j, ph in enumerate((0.0, 0.13, 0.30, 0.42)):
        p = sk.walk(ph); p["x"] = 520
        lay, mask, feet = sk.figure(p, CAST["hero"], ground=1400, scale=0.46)
        bb = lay.getbbox()
        fig = lay.crop((bb[0] - 6, bb[1] - 6, bb[2] + 6, bb[3] + 6))
        im.alpha_composite(fig, (110 + j * 330, SH - 330))
    im.convert("RGB").save(os.path.join(BUILD, "sample-sheet.png"))
    print("→ build/sample-sheet.png", (SW, SH))


def main():
    os.makedirs(BUILD, exist_ok=True)
    if "--sheet" in sys.argv:
        sheet()
        return
    env_shock = sk.envelope(vo.path(SHOCK_KEY))
    env_line = sk.envelope(vo.path(LINE_KEY))
    wav = audio(os.path.join(BUILD, "sample-audio.wav"))
    out = os.path.join(BUILD, "sample-motion.mp4")
    ff = vo.ffmpeg()
    proc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                             "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-", "-i", wav,
                             "-c:v", "libx264", "-preset", "medium", "-crf", "23",
                             "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
                             "-shortest", "-movflags", "+faststart", out],
                            stdin=subprocess.PIPE)
    n = int(DUR * FPS)
    for i in range(n):
        proc.stdin.write(frame(i / FPS, env_shock, env_line).tobytes())
        if i % 24 == 0:
            print("  frame", i, "/", n, flush=True)
    proc.stdin.close()
    proc.wait()
    print("→", out, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
