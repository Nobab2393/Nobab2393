"""রিগ ডেমো — ফুল-বডি অ্যানিমেশন, কোডে আঁকা।

কোনো স্প্রাইট নেই: কোমর, হাঁটু, গোড়ালি, কাঁধ, কনুই, কব্জি — সব জয়েন্টের কোণ প্রতি ফ্রেমে
হিসাব করা। হাঁটার চক্র (contact → down → passing → up), পা-হাতের বিপরীত দোলা, কোমরের
উঠানামা, কাঁধের মোচড়, মাথার ঝোঁক — আর পেছনে প্লেট, সামনে বৃষ্টি, নিচে ভেজা রাস্তায় প্রতিফলন।

    python3 rig_demo.py
"""

import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
SRC = os.path.join(HERE, "..", "salam-sir-01")
W, H, FPS, SR = 1080, 1920, 30, 48000
DUR = 9.0
N = int(DUR * FPS)


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * s + 0.5), int(im.height * s + 0.5)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((l, t, l + w, t + h))


# ---------------------------------------------------------------- the skeleton
class Rig:
    """পাশ থেকে দেখা মানুষ। সব মাপ ফ্রেমের উচ্চতার ভগ্নাংশে।"""

    def __init__(self, h=0.60):
        self.h = h
        self.head = 0.105
        self.torso = 0.250
        self.thigh = 0.215
        self.shin = 0.205
        self.upper = 0.165
        self.fore = 0.155

    def joints(self, x, ground, phase, lean=0.0, look=0.0, arm_swing=1.0, pose="walk"):
        Hh = self.h * H
        p = phase * 2 * np.pi
        # কোমর: দুই পায়ের মাঝে, হাঁটার ছন্দে ওঠা-নামা
        bob = -abs(np.sin(p)) * Hh * 0.016
        hip = np.array([x * W, ground - (self.thigh + self.shin) * Hh + bob])
        # torso lean
        la = np.radians(lean)
        neck = hip + np.array([np.sin(la) * self.torso * Hh, -np.cos(la) * self.torso * Hh])
        hd = neck + np.array([np.sin(la + look) * self.head * Hh * 0.75,
                              -np.cos(la + look) * self.head * Hh * 0.75])

        def leg(ph):
            # থাই-এর কোণ, হাঁটুর ভাঁজ — contact/down/passing/up
            th = np.sin(ph) * np.radians(26 if pose == "walk" else 6)
            kn = max(0.0, np.sin(ph - 0.9)) * np.radians(62 if pose == "walk" else 8)
            knee = hip + np.array([np.sin(th) * self.thigh * Hh, np.cos(th) * self.thigh * Hh])
            ank = knee + np.array([np.sin(th - kn) * self.shin * Hh, np.cos(th - kn) * self.shin * Hh])
            return knee, ank

        def arm(ph, side):
            sh = neck + np.array([0, self.head * Hh * 0.10])
            a = np.sin(ph) * np.radians(32) * arm_swing * side
            el = sh + np.array([np.sin(a) * self.upper * Hh, np.cos(a) * self.upper * Hh])
            f = a + np.radians(22) * side
            wr = el + np.array([np.sin(f) * self.fore * Hh, np.cos(f) * self.fore * Hh])
            return sh, el, wr

        kL, aL = leg(p)
        kR, aR = leg(p + np.pi)
        sL, eL, wL = arm(p + np.pi, 1)
        sR, eR, wR = arm(p, -1)
        return dict(hip=hip, neck=neck, head=hd, kL=kL, aL=aL, kR=kR, aR=aR,
                    sL=sL, eL=eL, wL=wL, sR=sR, eR=eR, wR=wR, Hh=Hh)


def limb(d, a, b, w, fill):
    d.line([tuple(a), tuple(b)], fill=fill, width=int(w))
    r = w / 2
    d.ellipse([a[0] - r, a[1] - r, a[0] + r, a[1] + r], fill=fill)
    d.ellipse([b[0] - r, b[1] - r, b[0] + r, b[1] + r], fill=fill)


def draw_figure(j, colour, shrink=1.0):
    """কোট-টুপি পরা সিলুয়েট: কাঁধ ঢালু, কোটের ঝুল, ব্রিম, বুট — সব পলিগন।"""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    Hh = j["Hh"] * shrink
    wl = Hh * 0.040          # পায়ের মোটা
    wt = Hh * 0.075          # torso
    n, hp, hd = j["neck"], j["hip"], j["head"]

    # পা
    limb(d, hp, j["kL"], wl * 1.05, colour)
    limb(d, j["kL"], j["aL"], wl * 0.92, colour)
    limb(d, hp, j["kR"], wl * 1.0, colour)
    limb(d, j["kR"], j["aR"], wl * 0.88, colour)
    for a in (j["aL"], j["aR"]):
        d.ellipse([a[0] - wl * 0.85, a[1] - wl * 0.30, a[0] + wl * 1.55, a[1] + wl * 0.40], fill=colour)

    # হাত (কোটের হাতা)
    limb(d, j["sL"], j["eL"], wl * 0.95, colour)
    limb(d, j["eL"], j["wL"], wl * 0.72, colour)
    limb(d, j["sR"], j["eR"], wl * 0.95, colour)
    limb(d, j["eR"], j["wR"], wl * 0.72, colour)

    # কোট: ঢালু কাঁধ → নিচে হালকা ছড়ানো, মাঝে ফাঁক
    sh_w = Hh * 0.098
    hem_w = Hh * 0.088
    top_y = n[1] + Hh * 0.012
    hem_y = hp[1] + Hh * 0.115
    d.polygon([(n[0] - sh_w, top_y), (n[0] + sh_w, top_y),
               (hp[0] + hem_w, hem_y), (hp[0] + hem_w * 0.10, hem_y - Hh * 0.02),
               (hp[0] - hem_w * 0.10, hem_y - Hh * 0.02), (hp[0] - hem_w, hem_y)],
              fill=colour)
    # কাঁধের গোল
    d.ellipse([n[0] - sh_w, top_y - Hh * 0.018, n[0] + sh_w, top_y + Hh * 0.030], fill=colour)
    # গলা
    limb(d, (n[0], n[1] + Hh * 0.005), (hd[0], hd[1] + Hh * 0.02), wl * 0.7, colour)

    # মাথা + টুপি
    r = Hh * 0.062
    d.ellipse([hd[0] - r, hd[1] - r * 0.95, hd[0] + r, hd[1] + r * 1.05], fill=colour)
    d.polygon([(hd[0] - r * 1.05, hd[1] - r * 0.55), (hd[0] + r * 1.05, hd[1] - r * 0.55),
               (hd[0] + r * 0.78, hd[1] - r * 1.55), (hd[0] - r * 0.78, hd[1] - r * 1.55)],
              fill=colour)
    d.ellipse([hd[0] - r * 1.65, hd[1] - r * 0.72, hd[0] + r * 1.65, hd[1] - r * 0.34], fill=colour)
    return layer


def main():
    os.makedirs(BUILD, exist_ok=True)
    plate = cover(Image.open(os.path.join(SRC, "scene", "P04.png")).convert("RGB"),
                  int(W * 1.2), int(H * 1.2))

    # প্লেটের আলো-ছায়ার সাথে মিলিয়ে একটা উষ্ণ রিম
    rim = (255, 148, 60, 255)
    body = (24, 24, 30, 255)

    out = os.path.join(BUILD, "rig.mp4")
    cmd = [ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    rig = Rig(h=0.62)
    rng = np.random.default_rng(4)

    for i in range(N):
        t = i / FPS
        u = t / DUR
        # হাঁটা সামনে এগোয়, শেষে থেমে যায়
        walk = min(1.0, max(0.0, (0.72 - u) / 0.18)) if u > 0.5 else 1.0
        phase = (t * 1.45) % 1.0
        x = 0.26 + 0.34 * (1 - np.exp(-2.2 * t))
        lean = 4.0 * walk + 1.2
        look = 6.0 * (1 - walk)
        j = rig.joints(x, 0.905 * H, phase * walk, lean=lean, look=look, arm_swing=walk)

        # ক্যামেরা: ধীরে ঢুকে আসে
        z = 1.0 + 0.10 * u
        ww, hh = plate.width / z, plate.height / z
        cx = min(max(plate.width * 0.5, ww / 2), plate.width - ww / 2)
        cy = min(max(plate.height * 0.5, hh / 2), plate.height - hh / 2)
        im = plate.resize((W, H), Image.BILINEAR,
                          box=(cx - ww / 2, cy - hh / 2, cx + ww / 2, cy + hh / 2)).convert("RGBA")

        # ভেজা রাস্তায় প্রতিফলন — মাটির রেখা ধরে উল্টে, চেপে, ঝাপসা করে
        g = 0.905 * H
        fig = draw_figure(j, body)
        refl = fig.transpose(Image.FLIP_TOP_BOTTOM)
        flat = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        flat.alpha_composite(refl, (0, int(2 * g - H + 1)))
        sq = flat.resize((W, int(H * 0.55)), Image.BILINEAR)
        canvas_r = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        canvas_r.alpha_composite(sq, (0, int(g)))
        a = np.asarray(canvas_r).astype(np.float32)
        a[..., 3] *= 0.18
        canvas_r = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA").filter(
            ImageFilter.GaussianBlur(4))
        im.alpha_composite(canvas_r)

        # রিম লাইট: শরীরের ছায়া একটু সরে বসিয়ে, মূল শরীর বাদ দিলে থাকে শুধু আলোর কিনারা
        m = np.asarray(fig)[..., 3].astype(np.float32) / 255.0
        for dx, dy, amt, blur in ((0.009, -0.002, 0.90, 0.0014), (0.018, -0.005, 0.40, 0.0038)):
            sx, sy = int(W * dx), int(H * dy)
            sh = np.zeros_like(m)
            sh[max(0, sy):H + min(0, sy), max(0, sx):W + min(0, sx)] = \
                m[max(0, -sy):H - max(0, sy), max(0, -sx):W - max(0, sx)]
            crescent = np.clip(sh - m, 0, 1) * amt
            rim = Image.fromarray((crescent * 255).astype(np.uint8), "L").filter(
                ImageFilter.GaussianBlur(max(0.6, H * blur)))
            layer = Image.new("RGBA", (W, H), (255, 150, 70, 0))
            layer.putalpha(rim)
            im.alpha_composite(layer)
        im.alpha_composite(fig)

        # বৃষ্টি
        rain = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(rain)
        for k in range(90):
            rx = rng.uniform(0, W)
            ry = rng.uniform(0, H)
            ln = rng.uniform(30, 90)
            d.line([(rx, ry), (rx - ln * 0.16, ry + ln)], fill=(190, 210, 230, 34), width=1)
        im.alpha_composite(rain)

        # গ্রেড + গ্রেইন + ভিনিয়েট (সালাম স্যারের রেন্ডারারের মতোই অনুভূতি)
        arr = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
        lum = (arr * np.array([0.299, 0.587, 0.114], np.float32)).sum(2, keepdims=True)
        arr = arr * np.array([0.95, 0.98, 1.05], np.float32)
        arr[..., 2] += 0.03 * np.clip(1 - lum * 1.6, 0, 1)[..., 0]
        arr = (arr - 0.5) * 1.10 + 0.5
        arr += rng.standard_normal((H, W, 1), dtype=np.float32) * 0.010
        y, x2 = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((x2 - W / 2) / (W * 0.8)) ** 2 + ((y - H * 0.46) / (H * 0.8)) ** 2)
        arr *= np.clip(1.05 - 0.40 * np.clip(r - 0.35, 0, 2) ** 2, 0.34, 1.0)[..., None]
        if u > 0.93:
            arr *= max(0.0, (1 - u) / 0.07)
        proc.stdin.write(np.clip(arr * 255, 0, 255).astype(np.uint8).tobytes())

    proc.stdin.close()
    proc.wait()

    # শব্দ: সালাম স্যারের টেক + হালকা ড্রোন
    src = os.path.join(SRC, "audio", "K7.mp3")
    raw = subprocess.run([ffmpeg(), "-v", "quiet", "-i", src, "-f", "f32le", "-ac", "2",
                          "-ar", str(SR), "-"], capture_output=True).stdout
    v = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    n = int(DUR * SR)
    buf = np.zeros((n, 2), np.float32)
    m = min(len(v), n - int(0.5 * SR))
    buf[int(0.5 * SR):int(0.5 * SR) + m] += v[:m]
    tt = np.arange(n) / SR
    drone = (0.5 * np.sin(2 * np.pi * 55 * tt) + 0.3 * np.sin(2 * np.pi * 82.5 * tt)).astype(np.float32)
    buf[:, 0] += drone * 0.09
    buf[:, 1] += drone * 0.09
    buf *= 0.92 / max(1e-6, float(np.abs(buf).max()))
    wav = os.path.join(BUILD, "rig.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(buf, -1, 1) * 32767).astype(np.int16).tobytes())

    final = os.path.join(HERE, "rig-demo-720x1280.mp4")
    subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", out, "-i", wav,
                    "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264", "-preset", "slow",
                    "-crf", "22", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
                    "-shortest", "-movflags", "+faststart", final], check=True)
    print("wrote", final)


if __name__ == "__main__":
    main()
