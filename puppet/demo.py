"""পুতুল ডেমো — হাঁটা, হাত নাড়া, মাথা কাত (৭২০×১২৮০, ৭ সেকেন্ড)।

প্রতি ফ্রেমে জয়েন্টের কোণ বদলায়; সুতো (string) জয়েন্টের পিক্সেল-বিন্দুতে বাঁধা,
তাই টান всегда ঠিক থাকে। ডান দিকে ছোট "control bar"।

    python3 demo.py            # build/puppet-demo-720x1280.mp4
"""

import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
sys.path.insert(0, os.path.join(HERE, "..", "salam-sir-01"))
import rig                      # noqa: E402
import make as SM               # noqa: E402
import btext                    # noqa: E402

BUILD = os.path.join(HERE, "build")
W, H, FPS, DUR = 720, 1280, 30, 7.0
N = int(DUR * FPS)
CREAM = (247, 241, 230)
FLOOR = (240, 231, 216)
SOFT = (168, 150, 132)
STRING = (146, 120, 96)
INK = (54, 41, 33)


def lerp(a, b, t):
    return a + (b - a) * max(0.0, min(1.0, t))


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def pose_at(t):
    """walk (0–3.2) → wave (3.2–5.6) → nod (5.6–7)."""
    p = dict(rig.POSE)
    if t < 3.2:                                   # হাঁটা
        ph = t * 2 * math.pi * 1.55
        sw = 26
        p.update(lean=3, neck=-2,
                 hL=sw * math.sin(ph), hR=-sw * math.sin(ph),
                 kL=-26 * max(0.0, math.sin(ph + 1.2)) - 6,
                 kR=-26 * max(0.0, math.sin(ph + 1.2 + math.pi)) - 6,
                 fL=-8 * math.sin(ph), fR=8 * math.sin(ph),
                 aL=-22 * math.sin(ph), aR=22 * math.sin(ph),
                 eL=16, eR=16)
    elif t < 5.6:                                 # হাত নাড়া
        k = ease((t - 3.2) / 0.5)
        wv = 26 * math.sin((t - 3.2) * 6.4)
        p.update(lean=0, neck=-4 * k,
                 aR=lerp(9, 148, k), eR=lerp(7, 30 + 0.55 * wv, k),
                 aL=9, eL=7, hL=4, hR=-4, kL=-4, kR=-2)
    else:                                         # মাথা কাত
        k = ease((t - 5.6) / 0.8)
        p.update(lean=lerp(0, 4, k), neck=lerp(-4, 9, k),
                 aR=lerp(148, 10, k), eR=lerp(30, 8, k),
                 aL=9, eL=7, hL=4, hR=-4, kL=-4, kR=-2)
    return p


def x_at(t):
    return lerp(0.62, 0.46, ease(t / 2.4))


def frame(i):
    t = i / FPS
    bg = Image.new("RGBA", (W, H), CREAM + (255,))
    d = ImageDraw.Draw(bg)
    d.rectangle([0, int(H * 0.86), W, H], fill=FLOOR + (255,))
    d.line([(0, int(H * 0.86)), (W, int(H * 0.86))], fill=(212, 196, 176, 255), width=3)

    # ঝুলন্ত বার
    bar_y = int(H * 0.075)
    d.rounded_rectangle([int(W * 0.30), bar_y, int(W * 0.70), bar_y + 16], 8,
                        fill=(126, 100, 78, 255))
    for fx in (0.36, 0.50, 0.64):
        d.line([(int(W * fx), bar_y + 16), (int(W * fx), int(H * 0.12))], fill=SOFT, width=2)

    # পুতুল
    pose = pose_at(t)
    f, tmap, J = rig.draw("arif", int(H * 0.62), pose, blink=(0.0 if (i // 22) % 3 else 1.0),
                          smile=0.5, mouth=0.0, want_map=True)
    ox = int(x_at(t) * W - f.width / 2)
    oy = int(H * 0.86) - f.height + int(f.height * 0.045)
    # সুতো — জয়েন্টের বিন্দুতে
    for key, bx in (("wrL", 0.34), ("headc", 0.50), ("wrR", 0.66)):
        px, py = tmap(J[key])
        px, py = ox + px, oy + py
        d.line([(int(W * bx), bar_y + 16), (px, py)], fill=STRING + (255,), width=2)

    bg.alpha_composite(f, (ox, oy))

    B = btext.B()
    B.draw(bg, (W // 2, H - 96), "সালাম, স্যার — পুতুল", 34, color=INK + (255,), anchor="mm")
    B.draw(bg, (W // 2, H - 52), "জয়েন্টে পিন · সুতোয় টান", 22,
           color=SOFT + (255,), anchor="mm")
    return bg.convert("RGB")


def audio(path):
    sr = 48000
    n = int(DUR * sr)
    tt = np.arange(n) / sr
    # হালকা কাঠের টোকা — প্রতিটা পায়ের ফোঁড়ে
    sig = np.zeros(n, dtype=np.float32)
    for k in range(int(DUR * 1.55) + 1):
        tt0 = k / 1.55
        amp = 0.16 if k % 2 == 0 else 0.11
        env = np.exp(-((tt - tt0) * 60) ** 2)
        sig += amp * env * np.sin(2 * np.pi * (210 if k % 2 == 0 else 165) * tt)
    # হালকা ড্রোন
    sig += 0.02 * np.sin(2 * np.pi * 96 * tt) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * tt))
    sig = np.clip(sig, -1, 1)
    data = (sig * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(data.tobytes())


def main():
    os.makedirs(BUILD, exist_ok=True)
    wav = os.path.join(BUILD, "puppet.wav")
    audio(wav)
    out = os.path.join(BUILD, "puppet-demo-720x1280.mp4")
    cmd = [SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(N):
        p.stdin.write(frame(i).tobytes())
        if i % 30 == 0:
            print(f"  {i} / {N}", flush=True)
    p.stdin.close()
    p.wait()
    print("→", out, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
