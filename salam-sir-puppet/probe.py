"""প্লেট অ্যানিমেটর — এক/একাধিক পেইন্টেড কীফ্রেম থেকে সিনেম্যাটিক মোশন।

    python3 probe.py            # build/probe-clip.mp4  (৮ সেকেন্ড, ২ শট, ডিসলভ)
"""

import math
import os
import random
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
from btext import B            # noqa: E402

W, H = 1080, 1920
OUT_W, OUT_H = 720, 1280
FPS = 24
BUILD = os.path.join(HERE, "build")
FFMPEG = None


# ---------------------------------------------------------------- প্লেট
def load(path, w=1080):
    im = Image.open(path).convert("RGB")
    # নিচের কালো পট্টি কেটে ফ্রেম ভরা
    k = w / im.width
    return im.resize((w, int(im.height * k)), Image.LANCZOS)


def plate_frame(src, zoom, fx, fy, rot=0.0):
    """src (≥1080 চওড়া) থেকে zoom/focus অনুযায়ী 1080×1920 ক্রপ।"""
    cw, ch = W / zoom, H / zoom
    cx, cy = fx * src.width, fy * src.height
    x0 = min(max(cx - cw / 2, 0), src.width - cw)
    y0 = min(max(cy - ch / 2, 0), src.height - ch)
    im = src.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize(
        (W, H), Image.LANCZOS)
    if abs(rot) > 0.02:
        im = im.rotate(rot, resample=Image.BICUBIC, center=(W / 2, H / 2))
        pad = Image.new("RGB", (W, H), (0, 0, 0))
        im = Image.blend(pad, im, 1.0)
        im = im.crop((0, 0, W, H))
    return im


def ease(u):
    return u * u * (3 - 2 * u)


def handheld(t, amp=1.0):
    """হাত-ক্যামেরার ক্ষুদ্র দোলন।"""
    return (math.sin(t * 1.7) * 0.55 + math.sin(t * 0.63 + 1.1) * 0.45) * amp


# ---------------------------------------------------------------- বৃষ্টি
def rain(size, t, seed=0, n=210, alpha=34):
    Wp, Hp = size
    lay = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rnd = random.Random(seed)
    for i in range(n):
        x = rnd.uniform(0, Wp)
        sp = rnd.uniform(1500, 3400)
        y = (rnd.uniform(0, Hp) + t * sp) % (Hp + 200) - 100
        ln = rnd.uniform(28, 110) * (Wp / 1080)
        a = int(alpha * rnd.uniform(0.35, 1.0) * (0.6 + 0.4 * math.sin(t * 3 + i)))
        w = max(1, int(1.2 * (Wp / 1080)))
        d.line([(x, y), (x - ln * 0.10, y + ln)], fill=(206, 226, 244, max(0, a)), width=w)
    return lay.filter(ImageFilter.GaussianBlur(0.6))


def flicker(t, amt=0.018):
    return 1.0 + amt * (math.sin(t * 23.0) * 0.5 + math.sin(t * 7.3 + 2) * 0.5)


# ---------------------------------------------------------------- লেখা
def subs(im, text, label=None):
    size = 46
    s = B().image(text, size, (250, 246, 236, 255))
    x = (W - s.width) // 2
    y = 1620
    scrim = Image.new("RGBA", (W, 340), (0, 0, 0, 0))
    dd = ImageDraw.Draw(scrim)
    for i in range(340):
        dd.line([(0, i), (W, i)], fill=(3, 4, 7, int(165 * (i / 340) ** 1.6)))
    im.alpha_composite(scrim, (0, H - 340))
    dd2 = ImageDraw.Draw(im)
    dd2.rectangle([x - 26, y + 8, x - 22, y + s.height - 8], fill=(198, 56, 46, 255))
    sh = B().image(text, size, (0, 0, 0, 160))
    im.alpha_composite(sh, (x + 2, y + 3))
    im.alpha_composite(s, (x, y))
    if label:
        B().draw(im, (x - 34, y - 36), label, 22, color=(188, 178, 166, 255), anchor="lt")


# ---------------------------------------------------------------- শট
SHOTS = [
    dict(png="build/probe-mirror.png", dur=4.6,
         cam=(1.06, 1.30, 0.50, 0.47, 0.17, 0.27),
         sub="প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।"),
    dict(png="build/probe-reveal.png", dur=4.6,
         cam=(1.26, 1.08, 0.55, 0.58, 0.30, 0.34),
         sub="“কবির না… আরিফ।”"),
]


def render(shots, fps=FPS, out_w=OUT_W):
    n_frames = int(sum(s["dur"] for s in shots) * fps)
    vid = os.path.join(BUILD, "probe-raw.mp4")
    ff = FFMPEG
    enc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{out_w}x{int(out_w * H / W)}", "-r", str(fps), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                            "-pix_fmt", "yuv420p", "-movflags", "+faststart", vid],
                           stdin=subprocess.PIPE)
    srcs = [load(os.path.join(HERE, s["png"])) for s in shots]
    bounds, acc = [], 0.0
    for s in shots:
        bounds.append((acc, acc + s["dur"]))
        acc += s["dur"]

    for i in range(n_frames):
        t = i / fps
        # ডিসলভ — শট-জunctionএ ০.৭ সেকেন্ড
        cur = next(j for j, (a, b) in enumerate(bounds) if a <= t < b or j == len(bounds) - 1)
        a0, a1 = bounds[cur]
        u = (t - a0) / (a1 - a0)
        zoom, fx, fy = blend_cam(shots, cur, u)
        im = plate_frame(srcs[cur], zoom, fx, fy,
                         rot=handheld(t, 0.12))
        # ক্রস-ডিসলভ
        if cur + 1 < len(shots) and (a1 - t) < 0.7:
            nxt = cur + 1
            k = 1 - (a1 - t) / 0.7
            z2, fx2, fy2 = blend_cam(shots, nxt, 0.0)
            im2 = plate_frame(srcs[nxt], z2, fx2, fy2, rot=handheld(t, 0.12))
            im = Image.blend(im, im2, ease(k))
        # শ্বাস নেওয়ার মতো হালকা উষ্ণ ঝলক
        im = Image.fromarray(np.clip(np.asarray(im) * flicker(t), 0, 255).astype(np.uint8))
        im = im.convert("RGBA")
        im.alpha_composite(rain((W, H), t, seed=7, alpha=30))
        cur_shot = shots[cur]
        if cur_shot.get("sub") and (t - a0) > 0.35:
            subs(im, cur_shot["sub"], "সালাম, স্যার")
        fr = im.convert("RGB").resize((out_w, int(out_w * H / W)), Image.LANCZOS)
        enc.stdin.write(fr.tobytes())
        if i % 24 == 0:
            print("  ", i, "/", n_frames, flush=True)
    enc.stdin.close()
    enc.wait()
    out = os.path.join(BUILD, "probe-clip.mp4")
    subprocess.run([ff, "-y", "-v", "error", "-i", vid, "-c", "copy", out], check=True)
    print("→", out, os.path.getsize(out) // 1024, "KB")


def blend_cam(shots, j, u):
    z0, z1, fx0, fx1, fy0, fy1 = shots[j]["cam"]
    k = ease(min(max(u, 0), 1))
    return (z0 + (z1 - z0) * k, fx0 + (fx1 - fx0) * k, fy0 + (fy1 - fy0) * k)


if __name__ == "__main__":
    import imageio_ffmpeg
    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
    render(SHOTS)
