"""art_demo — ইলাস্ট্রেটেড ব্যাকগ্রাউন্ডের লুক-শিট + ৮ সেকেন্ডের মোশন প্রুফ।

    python3 art_demo.py --sheet    # build/art-sheet.png  (৩ দৃশ্য, চরিত্র সহ)
    python3 art_demo.py            # build/art-motion.mp4 (অফিস → রাস্তা → পুরনো ঘর)

প্লেট: office_night (রাতের অফিস), street_night (ভেজা রাস্তা), room_flashback (পুরনো ঘর)।
ক্যামেরা: push-in, tracking — পারাল্যাক্সে পরতগুলো আলাদা গতিতে নড়ে।
"""

import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import art  # noqa: E402
import sk  # noqa: E402

BUILD = os.path.join(HERE, "build")
W, H, FPS = sk.W, sk.H, sk.FPS
DUR = 8.0

CAST = {
    "hero": dict(name="হিরো", col=(78, 158, 255), cap=True, skin=(196, 206, 224)),
    "friend": dict(name="বন্ধু", col=(92, 206, 132), cap=True, skin=(198, 192, 176)),
}


def ease(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


def clamp(v, a=0.0, b=1.0):
    return a if v < a else (b if v > b else v)


def blink_at(t, at, dur=0.16):
    return max(0.0, 1.0 - abs(t - at) / (dur * 0.5))


# ---------------------------------------------------------------- প্লেট (একবার গড়া)
_PLATE = {}


def plate(name, t=0.0):
    if name not in _PLATE:
        fn = art.SCENES[name]
        layers, fore, ground = fn(t)
        # রাস্তার স্থির বৃষ্টি-পরত সরিয়ে দিই — ডেমোতে বৃষ্টি প্রতি ফ্রেমে আঁকা হয়
        if name == "street":
            layers = [l for l in layers if l[1] < 1.0]
        _PLATE[name] = (layers, fore, ground)
    return _PLATE[name]


def rain_layer(t, n=340):
    lay = Image.new("RGBA", (sk.W + 2 * sk.PAD, sk.H + 2 * sk.PAD), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rnd = np.random.default_rng(5)
    ch = lay.height
    for i in range(n):
        x0 = rnd.uniform(-100, lay.width)
        sp = 1400.0 * (0.55 + rnd.random())
        ph = rnd.uniform(0, ch)
        y0 = (ph + t * sp) % (ch + 240) - 120
        ln = 34 + 80 * rnd.random()
        d.line([(x0, y0), (x0 - 0.22 * ln, y0 + ln)],
               fill=(186, 212, 234, int(26 + 36 * rnd.random())), width=1)
    return lay


def hero_idle(t, x=540, turn=0.0, mood=0.1):
    p = dict(sk.pose(ll_u=3, ll_f=-5, rl_u=-3, rl_f=2), x=x, turn=turn, mood=mood)
    p = sk.add(p, dict(lean=0.9 * math.sin(2 * math.pi * 0.27 * t),
                       bob=-2.2 * math.sin(2 * math.pi * 0.27 * t),
                       head=0.6 * math.sin(2 * math.pi * 0.19 * t + 0.7),
                       la_f=2.0 * math.sin(2 * math.pi * 0.31 * t)))
    p["eyes"] = 1.0 - 0.95 * max(blink_at(t, 1.25), blink_at(t, 2.55))
    return p


CYCLE = 0.78          # এক হাঁটা-সাইকেল (সেকেন্ড)
STRIDE_PX = 213.0     # স্কেল ১.৬২-এ এক সাইকেলে পা এগোয় — ফুট-স্কেট এড়াতে এটাই গতি


def hero_walk(t, x0=150.0, x1=620.0):
    """হেঁটে আসা, তারপর গতি-ভেঙে দাঁড়ানো (anticipation/overshoot ছাড়া পা টেনে নামে)।"""
    dur = (x1 - x0) / STRIDE_PX * CYCLE
    u = clamp(t / dur)
    x = x0 + (x1 - x0) * u
    p = sk.walk((t / CYCLE) % 1.0, stride=1.0, lift=1.0, arm=1.0, lean=6.0)
    p["x"] = x
    if t > dur:
        k = ease(clamp((t - dur) / 0.6))
        idle = sk.pose(ll_u=3, ll_f=-5, rl_u=-3, rl_f=2, x=x, turn=0.2, mood=0.1)
        idle = sk.add(idle, dict(lean=0.9 * math.sin(2 * math.pi * 0.3 * t),
                                 bob=-2.0 * math.sin(2 * math.pi * 0.3 * t),
                                 ra_f=2.0 * math.sin(2 * math.pi * 0.3 * t)))
        idle["eyes"] = 1.0 - 0.95 * max(blink_at(t, dur + 0.5), blink_at(t, dur + 1.35))
        p = sk.mix(p, idle, k)
    else:
        p["eyes"] = 1.0 - 0.95 * max(blink_at(t, 0.9), blink_at(t, 2.2))
    return p, u


def frame(t):
    """tl (সেকেন্ড) → RGB ফ্রেম।"""
    if t < 3.0:                                    # ১) অফিস — push-in
        layers, fore, ground = plate("office")
        u = t / 3.0
        p = hero_idle(t, x=540, turn=0.15 + 0.45 * ease(clamp((t - 1.8) / 0.7)),
                      mood=0.12 - 0.2 * clamp((t - 2.0) / 0.8))
        im = sk.compose(layers, [sk.fig_at(p, CAST["hero"], ground=ground, scale=1.62)],
                        cam=dict(zoom=1.02 + 0.075 * ease(u), y=-14 * ease(u)), fore=fore)
        im = sk.grade(im.convert("RGB"), cold=0.8, contrast=1.04, sat=0.97)
        im = sk.vignette(im, 0.30)
        return sk.grain(im, seed=int(t * 24) + 1, amount=3.2)

    if t < 6.0:                                    # ২) রাস্তা — হেঁটে আসা, ট্র্যাকিং
        tt = t - 3.0
        layers, fore, ground = plate("street")
        p, u = hero_walk(tt)
        layers = layers + [(rain_layer(t), 1.12)]
        im = sk.compose(layers, [sk.fig_at(p, CAST["hero"], ground=ground, scale=1.62)],
                        cam=dict(zoom=1.045, x=(p["x"] - 540) * 0.45), fore=fore)
        im = sk.grade(im.convert("RGB"), cold=0.9, contrast=1.05, sat=0.94)
        im = sk.vignette(im, 0.34)
        return sk.grain(im, seed=int(t * 24) + 2, amount=3.6)

    # ৩) পুরনো ঘর — ধীর প্যান
    tt = t - 6.0
    layers, fore, ground = plate("room")
    u = tt / (DUR - 6.0)
    p = hero_idle(tt, x=610, turn=0.35, mood=0.05)
    im = sk.compose(layers, [sk.fig_at(p, CAST["friend"], ground=ground, scale=1.58)],
                    cam=dict(zoom=1.03 + 0.06 * ease(u), x=-26 * ease(u)), fore=fore)
    im = sk.grade(im.convert("RGB"), cold=-0.10, contrast=1.06, sat=1.0)
    im = sk.vignette(im, 0.30)
    return sk.grain(im, seed=int(t * 24) + 3, amount=3.4)


# ---------------------------------------------------------------- লুক-শিট
def sheet(out):
    shots = [
        ("office", CAST["hero"], dict(x=545, turn=0.3), 0.8, 0.30),
        ("street", CAST["hero"], dict(x=520, turn=0.2), 0.9, 0.34),
        ("room", CAST["friend"], dict(x=560, turn=0.35), -0.10, 0.30),
    ]
    tw, th = 360, 640
    pad = 14
    head = 64
    lab = 46
    cw = tw * 3 + pad * 4
    ch = head + th + lab + pad * 2
    canvas = Image.new("RGB", (cw, ch), (10, 11, 14))
    d = ImageDraw.Draw(canvas)
    d.text((pad, 18), "ILLUSTRATED PLATES · 3 SCENES", fill=(236, 236, 240))
    for i, (name, ch_, pos, cold, vig) in enumerate(shots):
        layers, fore, ground = plate(name)
        p = dict(sk.pose(ll_u=3, ll_f=-5, rl_u=-3, rl_f=2), **pos)
        im = sk.compose(layers, [sk.fig_at(p, ch_, ground=ground, scale=1.58)],
                        cam=dict(zoom=1.02), fore=fore)
        im = sk.grade(im.convert("RGB"), cold=cold, contrast=1.04, sat=0.97)
        im = sk.vignette(im, vig)
        im = im.resize((tw, th), Image.LANCZOS)
        x = pad + i * (tw + pad)
        canvas.paste(im, (x, head))
        d.rectangle([x, head, x + tw - 1, head + th - 1], outline=(52, 56, 64))
        d.text((x + 6, head + th + 14), name.upper(), fill=(200, 206, 216))
    canvas.save(out)
    return canvas.size


def render(out):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    n = int(DUR * FPS)
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "23",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p",
           "-movflags", "+faststart", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        t = i / FPS
        proc.stdin.write(frame(t).tobytes())
        if i % 24 == 0:
            print(f"  {i}/{n}", flush=True)
    proc.stdin.close()
    proc.wait()
    return n


if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    if "--sheet" in sys.argv:
        size = sheet(os.path.join(BUILD, "art-sheet.png"))
        print("sheet", size)
    else:
        n = render(os.path.join(BUILD, "art-motion.mp4"))
        print("frames", n, "→ build/art-motion.mp4")
