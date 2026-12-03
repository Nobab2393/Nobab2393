"""কাগজের পুতুল — ২ডি পাপেট নমুনা: শরীরটা কতদূর নড়তে পারে।

মুখের নমুনার (sample.py) জোড়া এই পরীক্ষা — এবার ক্যামেরা সরে গিয়ে পুরো পুতুল।
দশ টুকরো, সত্যিকারের জয়েন্ট, আর প্রতিটার নিচে আলাদা ছায়া। মাঝখানে পুতুলটা টুকরোয়
ভেঙে ভেসে ওঠে, তারপর আবার জোড়া লাগে — কাগজের পুতুলের নিজস্ব ভাষা।

    python3 puppet.py --stills 1.3,3.2,5.2,6.8,8.3,9.9
    python3 puppet.py --crf 20
"""

import argparse
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
W, H, FPS = 1080, 1920, 30
STEP = 2.0
TOTAL = 12.0

sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "cel"))
sys.path.insert(0, os.path.dirname(HERE))
import rig as RIG            # noqa: E402
import make as SM            # noqa: E402
import make_paper as MP      # noqa: E402
import face as FA            # noqa: E402
from sample import _discs, chip, grade_soft, place   # noqa: E402

NAME = "arif"
FACE = FA.Face(NAME, over=FA.ARIF)

IDLE = dict(armL=74, armR=76, elbowL=12, elbowR=10, thighL=0, thighR=0,
            kneeL=0, kneeR=0, head=0.0, lean=0.0)

def A(**kw):
    return dict(IDLE, **kw)


POSES = [
    (0.00, IDLE),
    (1.45, IDLE),
    (1.75, A(armR=-54, elbowR=-8)),
    (2.05, A(armR=-64, elbowR=16)),
    (2.35, A(armR=-60, elbowR=-14)),
    (2.65, A(armR=-64, elbowR=16)),
    (3.05, A(armL=-58, armR=-62, elbowL=16, elbowR=18, head=-2)),
    (3.60, A(armL=-12, armR=-14, elbowL=20, elbowR=18)),
    (4.20, A(armL=46, armR=44, elbowL=70, elbowR=68)),
    (6.35, A(armL=46, armR=44, elbowL=70, elbowR=68)),
    (7.00, A(armL=66, armR=64, elbowL=16, elbowR=14, thighL=-10, thighR=-10,
             kneeL=12, kneeR=12, lean=1.2)),
    (7.70, A(armL=68, armR=66, elbowL=14, elbowR=12, thighL=-5, thighR=-5,
             kneeL=6, kneeR=6, lean=0.4)),
    (8.55, A(armL=70, armR=68, elbowL=12, elbowR=10)),
    (9.05, A(armR=-60, elbowR=18)),
    (9.40, A(armR=-64, elbowR=16)),
    (9.75, A(armR=-60, elbowR=-14)),
    (10.10, A(armR=-64, elbowR=16)),
    (10.45, A(armR=-62, elbowR=16)),
    (11.20, IDLE),
]
EXPLODE = [(0.0, 0.0), (4.25, 0.0), (5.00, 1.0), (5.85, 1.0), (6.35, 0.0)]
FLIP = [(0.0, 0.0), (8.55, 0.0), (8.95, 1.0)]
HEADS = [(0.0, 0.0), (3.0, -2.0), (4.3, 0.0), (5.2, -5.0), (6.3, 0.0),
         (7.0, -3.0), (7.9, -1.0), (8.6, 2.0), (9.5, -3.0), (11.2, 0.0)]
BLINKS = [0.95, 2.55, 5.95, 7.45, 10.35, 11.3]
CHIPS = [(0.25, 1.55, "পুতুল · ১০ টুকরো"),
         (1.65, 3.00, "কাঁধ + কনুই"),
         (3.10, 4.20, "দুই হাত"),
         (4.30, 6.30, "স্তরে স্তরে · আলাদা ছায়া"),
         (6.45, 8.10, "কোমর + হাঁটু"),
         (8.45, 9.35, "কাগজের পাল্টা")]


def lerp(keys, t):
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t0 <= t <= t1:
            k = (t - t0) / max(1e-6, t1 - t0)
            if isinstance(v0, dict):
                return {kk: v0.get(kk, 0) + (v1.get(kk, 0) - v0.get(kk, 0)) * k for kk in v0}
            return v0 + (v1 - v0) * k
    return keys[-1][1]


def blink_at(t):
    for b in BLINKS:
        d = t - b
        if 0 <= d < 1.0 / 15:
            return 1.0
        if -1.0 / 30 <= d < 0:
            return 0.45
    return 0.0


def stage(u):
    """কাগজের মঞ্চ — ক্রিম দেয়াল, ছেঁড়া মেঝে, পেছনে আলোর গোলা।"""
    im = Image.new("RGBA", (W, H), (241, 232, 214, 255))
    d = ImageDraw.Draw(im)
    # দেয়ালে কাগজের জোড়
    for i in range(5):
        y = int(H * 0.11 * (i + 1)) - 20
        d.line([0, y, W, y + 6], fill=(224, 213, 194, 255), width=3)
    # পেছনের আলো
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([W * 0.10, -H * 0.16, W * 0.90, H * 0.62], fill=(255, 249, 232, 210))
    gl = gl.filter(ImageFilter.GaussianBlur(90))
    im.alpha_composite(gl)
    # ছেঁড়া মেঝে
    rng = np.random.default_rng(7)
    fl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dl = ImageDraw.Draw(fl)
    top = int(H * 0.80 + 6 * np.sin(u * 3))
    pts = [(0, H)]
    for x in range(0, W + 40, 40):
        pts.append((x, top + rng.uniform(-9, 9)))
    pts.append((W, H))
    dl.polygon(pts, fill=(214, 200, 178, 255))
    fl = fl.filter(ImageFilter.GaussianBlur(0.6))
    im.alpha_composite(MP.drop_shadow(fl, off=(0, -6), blur=12, alpha=90))
    im.alpha_composite(fl)
    return im


def build(t):
    ang = lerp(POSES, t)
    ang["head"] = lerp(HEADS, t)
    e = 0.55 * lerp(EXPLODE, t)
    r = _discs(RIG.rig(NAME))
    ops, lean = r.ops(**ang)
    fig = Image.new("RGBA", (r.W, r.H), (0, 0, 0, 0))
    face = FACE.render(v=0, amt=0.0, blink=blink_at(t),
                       gaze=(0.4 * np.sin(t * 0.9), 1.6) if 6.5 < t < 8.0 else (0.0, 0.0),
                       brow=0.0)
    a = np.asarray(face).astype(np.float32)
    nh = a.shape[0]
    a[..., 3] *= (1.0 - 0.92 * np.clip((np.arange(nh) - (nh - 7)) / 7.0, 0, 1))[:, None]
    face = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    rot, _c = RIG._rot(face, r.parts["head"]["pivot"], ang["head"])
    ops = list(ops)
    ops[-1] = (rot, ops[-1][1], ops[-1][2])

    cx, cy = r.W * 0.5, r.H * 0.46
    for img, ox, oy in ops:
        tw = 2.0 if e < 0.02 else 2.0 + 5.0 * e
        off = (int(round(5 + 9 * e)), int(round(7 + 13 * e)))
        sh = MP.drop_shadow(img, off=off, blur=7 + 2 * tw, alpha=int(125 - 45 * e))
        px, py = ox + img.width / 2.0, oy + img.height / 2.0
        dx, dy = (px - cx) * 0.42 * e, (py - cy) * 0.30 * e
        fig.alpha_composite(sh, (int(ox + dx + off[0]), int(oy + dy + off[1])))
        fig.alpha_composite(img, (int(ox + dx), int(oy + dy)))
    if abs(lean) > 0.05:
        fig = fig.rotate(lean, resample=Image.BICUBIC, center=(r.mid, r.crotch))
    return fig


def frame_at(t):
    ts = round(t * FPS / STEP) * STEP / FPS
    im = stage(ts / TOTAL)
    fig = build(ts)

    f = lerp(FLIP, ts)
    hp = int(H * (0.715 + 0.004 * np.sin(ts * 1.9)))
    wp = max(1, int(fig.width * hp / fig.height))
    if 0.02 < f < 0.98:                       # কাগজটা শূন্যে ঘুরছে — চওড়া কমে যায়
        sx = max(0.22, abs(np.cos(np.pi * f)))
        fig = fig.resize((max(6, int(fig.width * sx)), fig.height), Image.BILINEAR)
    if f >= 0.5:
        from PIL import ImageOps
        fig = ImageOps.mirror(fig)
    place(im, fig, h=hp / H, x=0.50, feet=0.955,
          tint=(1.02, 0.995, 0.965) if f >= 0.5 else (1.03, 1.0, 0.97))

    d = ImageDraw.Draw(im)
    d.text((W // 2, 58), "সালাম, স্যার", font=MP.bfont(30), fill=(38, 34, 30, 245), anchor="ma")
    d.text((W // 2, 96), "কাগজের পুতুল · ২ডি পাপেট নমুনা", font=MP.bfont(22),
           fill=(92, 84, 74, 240), anchor="ma")

    for t0, t1, text in CHIPS:
        if t0 - 0.2 <= ts <= t1 + 0.2:
            a = min(1.0, (ts - t0 + 0.2) / 0.2, (t1 + 0.2 - ts) / 0.2)
            c = chip(text).copy()
            ar = np.asarray(c).astype(np.float32)
            ar[..., 3] *= max(0.0, min(1.0, a))
            im.alpha_composite(Image.fromarray(np.clip(ar, 0, 255).astype(np.uint8), "RGBA"),
                               (44, 150))

    out = im.convert("RGB")
    if t < 0.4:
        out = Image.blend(Image.new("RGB", (W, H), (24, 22, 20)), out, t / 0.4)
    if TOTAL - t < 0.30:
        out = Image.blend(Image.new("RGB", (W, H), (24, 22, 20)), out,
                          max(0.0, (TOTAL - t) / 0.30))
    out = grade_soft(out, t, k=0.32)
    a = np.asarray(out).astype(np.float32) * 1.07
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crf", type=int, default=20)
    ap.add_argument("--stills", default="")
    a = ap.parse_args()
    os.makedirs(BUILD, exist_ok=True)
    if a.stills:
        for s in a.stills.split(","):
            t = float(s)
            p = os.path.join(BUILD, "pstill-%04.2f.png" % t)
            frame_at(t).save(p)
            print("  still", t, "->", p)
        return
    out = os.path.join(HERE, "salam-sir-01-paper-puppet-1080x1920.mp4")
    vid = os.path.join(BUILD, "puppet.mp4")
    proc = subprocess.Popen([SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo",
                             "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H),
                             "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                             "-preset", "slow", "-crf", str(a.crf),
                             "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    frames = int(round(TOTAL * FPS))
    for i in range(frames):
        proc.stdin.write(frame_at(i / FPS).tobytes())
        if i % 30 == 0:
            print("      %3d / %d" % (i, frames), flush=True)
    proc.stdin.close()
    proc.wait()
    wav = os.path.join(BUILD, "puppet.wav")
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i",
                    os.path.join(os.path.dirname(HERE), "audio", "B3.mp3"),
                    "-t", "%.2f" % TOTAL, "-af",
                    "volume=0.55,afade=t=in:st=0:d=0.6,afade=t=out:st=%.2f:d=0.9" % (TOTAL - 1.0),
                    "-ar", "48000", "-ac", "2", wav], check=True)
    SM.mux(vid, wav, out)
    print("wrote", out, "%.1f MB" % (os.path.getsize(out) / 1e6))


if __name__ == "__main__":
    main()
