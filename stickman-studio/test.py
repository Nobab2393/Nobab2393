"""test — ৮ সেকেন্ডের মোশন টেস্ট (আরিফ ঢোকে → থামে → লাইন বলে → মিররের দিকে তাকায়)।

    python3 test.py            # build/motion-test.mp4 (1080×1920, 24 fps)

স্টেপ ২ (মাস্টার প্রম্পট): মোশন + লুক অ্যাপ্রুভ হলে তবেই পুরো ফিল্ম।
"""

import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sk  # noqa: E402

VO = os.path.join(HERE, "..", "salam-sir-puppet", "build", "vo")
BUILD = os.path.join(HERE, "build")
OUT_W, OUT_H = 1080, 1920
DUR = 8.0
N = int(DUR * sk.FPS)
GROUND = 1500
LINE_AT = 3.05          # কণ্ঠ শুরু
LINE = "প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।"

STRIDE_PX = 2 * 202 * math.sin(math.radians(19))
WALK_SPEED = 250.0                      # px/s


def ease_io(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


def damped(t, amp=1.0, freq=2.4, decay=6.0):
    return amp * math.exp(-decay * t) * math.cos(2 * math.pi * freq * t)


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def fit_lines(text, size, maxw=960):
    """টেক্সট ফ্রেমে না ধরলে ছোট করে / দুই লাইনে ভাঙে।"""
    im = sk.B().image(text, size, (255, 255, 255, 255))
    if im.width <= maxw:
        return text, size
    words = text.split(" ")
    best, bi = None, 1
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        w = max(sk.B().image(a, size, (255, 255, 255, 255)).width,
                sk.B().image(b, size, (255, 255, 255, 255)).width)
        if best is None or w < best:
            best, bi = w, i
    a, b = " ".join(words[:bi]), " ".join(words[bi:])
    if best <= maxw:
        return a + "\n" + b, size
    return text, max(38, int(size * maxw / im.width))


def subtitle(im, text, col=(78, 158, 255), label="আরিফ", alpha=1.0):
    if alpha <= 0.02:
        return
    d = ImageDraw.Draw(im)
    text, size = fit_lines(text, 50)
    lines = text.split("\n")
    imgs = [sk.B().image(ln, size, (250, 246, 238, 255)) for ln in lines]
    lh = int(size * 1.34)
    y = 1548 - (len(imgs) - 1) * lh
    for i in range(320):
        d.line([(0, OUT_H - 320 + i), (OUT_W, OUT_H - 320 + i)],
               fill=(2, 4, 8, int(158 * alpha * (i / 320) ** 1.5)))
    for k, im2 in enumerate(imgs):
        x = (OUT_W - im2.width) // 2
        yy = y + k * lh
        sh = sk.B().image(lines[k], size, (0, 0, 0, int(205 * alpha)))
        for dx, dy in ((2, 3), (-2, 3), (2, -3), (-2, -3)):
            im.alpha_composite(sh, (x + dx, yy + dy))
        if alpha < 1:
            im2 = im2.copy()
            im2.putalpha(im2.split()[-1].point(lambda v: int(v * alpha)))
        im.alpha_composite(im2, (x, yy))
        if k == 0:
            lab = sk.B().image(label, 24, tuple(col) + (int(232 * alpha),))
            im.alpha_composite(lab, (x, yy - 36))
            d.rectangle([x - 30, yy + 8, x - 25, yy + 52],
                        fill=tuple(col) + (int(255 * alpha),))


def build_env():
    path = os.path.join(VO, "mirror_0.mp3")
    env = sk.envelope(path)
    return path, env


def main():
    os.makedirs(BUILD, exist_ok=True)
    vo_path, env = build_env()
    layers = sk.room_layers(0.0, ground_y=GROUND)

    # অডিও: ভয়েস + ঘরের নিচু গুঞ্জন
    wav = os.path.join(BUILD, "test-audio.wav")
    sr = 44100
    n = int(DUR * sr)
    t = np.arange(n) / sr
    bed = (0.020 * np.sin(2 * np.pi * 58 * t) + 0.010 * np.sin(2 * np.pi * 116 * t + 1.1))
    bed *= np.clip(1.2 - t / DUR, 0, 1)
    rng = np.random.default_rng(4)
    bed += rng.normal(0, 0.0022, n).astype(np.float32)
    audio = np.zeros(n, np.float32)
    audio += bed.astype(np.float32)
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", vo_path, "-ac", "1",
                          "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    v = np.frombuffer(raw, np.float32)
    off = int(LINE_AT * sr)
    m = min(len(v), n - off)
    audio[off:off + m] += v[:m] * 0.92
    audio = np.clip(audio, -1, 1)
    pcm = (audio * 32767).astype(np.int16)
    import wave
    with wave.open(wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())

    out = os.path.join(BUILD, "motion-test.mp4")
    cmd = [ffmpeg(), "-y", "-v", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (OUT_W, OUT_H),
           "-r", str(sk.FPS), "-i", "-", "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", "20",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
           "-shortest", "-movflags", "+faststart", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    start_x = -160
    stop_x = 470
    walk_dur = (stop_x - start_x) / WALK_SPEED
    for i in range(N):
        tl = i / sk.FPS

        # --- অবস্থান ও পোজ
        if tl < walk_dur:
            u = tl / walk_dur
            x = start_x + (stop_x - start_x) * u
            phase = (x - start_x) / (2 * STRIDE_PX)
            p = sk.walk(phase, stride=1.0)
            p["x"] = x
            p["eyes"] = 1.0 - sk.blink_at(tl, 1.3) * 0.9
        else:
            st = tl - walk_dur
            p = dict(sk.STAND)
            p["x"] = stop_x
            # থামার ওজন: সামান্য পিছিয়ে গিয়ে সামনে বসা
            p["lean"] = 6.0 + damped(st, 4.2, 2.0, 5.0)
            p["bob"] = -damped(st, 7.0, 2.6, 6.0)
            p["la_u"] = lerp_safe(10, -8, ease_io(st / 0.5))
            p["turn"] = 0.10 * (1 - ease_io(st / 0.6))
            p["eyes"] = 1.0 - sk.blink_at(tl, 2.1) * 0.95

        # --- শ্বাস (সবসময় চলে)
        p = sk.add(p, dict(lean=0.7 * math.sin(2 * math.pi * 0.32 * tl),
                           bob=-2.2 * math.sin(2 * math.pi * 0.32 * tl),
                           head=0.5 * math.sin(2 * math.pi * 0.24 * tl + 0.7)))

        # --- কথা বলা
        if LINE_AT <= tl <= LINE_AT + len(env) / sk.FPS:
            k = int((tl - LINE_AT) * sk.FPS)
            m = float(env[k]) if 0 <= k < len(env) else 0.0
            p["mouth"] = min(1.0, m * 1.35)
            # মাথা নাড়া + হাতের ইশারা (কণ্ঠের তালে)
            p["nod"] = 0.30 * m
            p["head"] = 1.6 * m
            beat = math.sin(2 * math.pi * 0.9 * (tl - LINE_AT))
            p["ra_u"] = -6 - 26 * m
            p["ra_f"] = 34 + 16 * m
            p["la_u"] = 10 + 8 * beat * m
            p["mood"] = 0.05
            p["brow"] = -0.25 * m

        # --- শেষে মিররের দিকে তাকানো
        turn_at = LINE_AT + len(env) / sk.FPS + 0.15
        if tl > turn_at:
            u = ease_io((tl - turn_at) / 1.0)
            p["turn"] = 0.10 + 0.72 * u
            p["head"] = 1.0 * u
            p["nod"] = -0.2 * u
            p["mood"] = -0.15 * u

        # --- ক্যামেরা: ধীর পুশ-ইন
        z = 1.015 + 0.055 * ease_io(tl / DUR)
        cam = dict(zoom=z, x=-14 * ease_io(tl / DUR), y=6 * ease_io(tl / DUR))

        fig = sk.fig_at(p, sk.CAST["arif"], ground=GROUND, scale=1.62)
        frame = sk.compose(layers, [fig], cam=cam)
        frame = sk.grade(frame, cold=0.85)
        frame = sk.vignette(frame, 0.36)
        frame = sk.grain(frame, seed=i * 3 + 5, amount=4.0).convert("RGBA")

        # --- সাবটাইটেল
        if LINE_AT - 0.15 <= tl <= LINE_AT + len(env) / sk.FPS + 0.35:
            a = min(1.0, (tl - (LINE_AT - 0.15)) / 0.25)
            b = min(1.0, (LINE_AT + len(env) / sk.FPS + 0.35 - tl) / 0.25)
            subtitle(frame, LINE, alpha=max(0.0, min(a, b)))

        proc.stdin.write(frame.convert("RGB").tobytes())
        if i % 24 == 0:
            print("  frame", i, "/", N, flush=True)

    proc.stdin.close()
    proc.wait()
    print("→", out, os.path.getsize(out) // 1024, "KB")


def lerp_safe(a, b, u):
    return a + (b - a) * max(0.0, min(1.0, u))


if __name__ == "__main__":
    main()
